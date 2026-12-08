// Server function "meeting-assistant" (Supabase Edge Function) for the Client Meetings app (app/meetings/).
// Steps, each started by the browser and run in the background (the browser watches the meeting's status):
//   transcribe: recording in the private "meetings" bucket -> ElevenLabs Scribe -> transcript (status transcribed)
//   analyse:    transcript -> Claude, in parts that run side by side (summary, strategy, plan, analysis pieces),
//               each in its own call so none passes the server time limit -> one result (status done)
// Every request checks the Supabase login, the meeting_members list and that the meeting belongs to the caller.
// Deploy: supabase functions deploy meeting-assistant
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.118.0";
import { appendRecording, CFG, interviewBlock, kindOf, questionsRequest, type MeetingInfo, mergeTracks, numberedTranscript, runAiPart, StepError, systemPrompt, transcribe, transcriptForAi, type Segment, userMessage } from "./analyse.ts";
import { analysisRanges, anyRunning, assemble, failureText, jobOf, type Jobs, overall, partList, partsToRun } from "./parts.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const env = (k: string, d = "") => Deno.env.get(k) ?? d;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STALE_MS = 10 * 60_000;   // a step that shows "running" for longer than this has died and may be started again

const db: SupabaseClient = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });

class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

function cors(req: Request): Record<string, string> {
  const allowed = env("MEETING_ALLOWED_ORIGINS", "*").split(",").map((s) => s.trim()).filter(Boolean), origin = req.headers.get("Origin") || "";
  const allow = allowed.includes("*") ? "*" : allowed.includes(origin) ? origin : allowed[0] || "";
  return { "Access-Control-Allow-Origin": allow, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const json = (req: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(req) } });

async function whoAmI(req: Request): Promise<{ id: string; email: string }> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new HttpError(401, "Please sign in again.");
  const u = await db.auth.getUser(jwt);
  if (u.error || !u.data.user) throw new HttpError(401, "Please sign in again.");
  const email = (u.data.user.email || "").toLowerCase();
  const m = await db.from("meeting_members").select("email").eq("email", email).maybeSingle();
  if (m.error) throw new Error("member check: " + m.error.message);
  if (!m.data) throw new HttpError(403, "This login may not use Client Meetings. Ask the admin to add your e-mail.");
  return { id: u.data.user.id, email };
}

type Meeting = {
  id: string; owner: string; client_name: string; title: string; meeting_date: string; out_lang: string; context: string; agenda: string;
  source: string; audio_path: string | null; status: string; updated_at: string; transcript: Segment[] | null;
  transcript_text: string | null; speakers: Record<string, string>; line_speakers: Record<string, string>; jobs: Jobs;
  notes: string; notes_in_summary: boolean;
  kind: string; interviewee: string; interviewee_role: string; questions: string[]; question_marks: { i: number; t: number }[];
  guest_audio_path: string | null; guest_offset_ms: number | null; jd: string;
  duration_sec: number | null; stt_seconds: number | null; extra_audio: { path: string; offset: number; duration_sec: number; part: number }[];
};

async function load(id: string, owner: string): Promise<Meeting> {
  if (!UUID.test(id)) throw new HttpError(400, "Wrong meeting id.");
  const r = await db.from("meetings").select("*").eq("id", id).maybeSingle();
  if (r.error) throw new Error("meeting: " + r.error.message);
  if (!r.data || r.data.owner !== owner) throw new HttpError(404, "Meeting not found.");
  return r.data as Meeting;
}

async function setRow(id: string, patch: Record<string, unknown>) {
  const r = await db.from("meetings").update(patch).eq("id", id);
  if (r.error) console.error("update meeting", id, r.error.message);
}

const transcribing = (m: Meeting) => m.status === "transcribing" && Date.now() - Date.parse(m.updated_at) < STALE_MS;

/** Makes the transcript of the meeting's recording, or (append) of a recording added later, which is put after it. */
async function runTranscribe(m: Meeting, opts: { language?: string; speakers?: number }, append?: { path: string; part: number }) {
  try {
    if (!append && m.guest_audio_path) return await transcribeInterview(m, opts);   // online meeting or interview: mic + Meet
    const signed = await db.storage.from("meetings").createSignedUrl(append?.path ?? m.audio_path!, 3600);
    if (signed.error || !signed.data) throw new StepError("The recording file was not found in storage.");
    const t = await transcribe(signed.data.signedUrl, opts);
    if (!t.segments.length) throw new StepError("No speech was found in the recording.");
    if (append) {
      const all = appendRecording(m.transcript || [], t.segments, m.duration_sec || 0, append.part);
      const ids = [...new Set(all.segments.map((s) => s.speaker))];
      await setRow(m.id, {
        status: "transcribed", error: null, transcript: all.segments, duration_sec: all.duration,
        stt_seconds: (m.stt_seconds || 0) + t.seconds,
        extra_audio: [...(m.extra_audio || []), { path: append.path, offset: all.offset, duration_sec: t.seconds, part: append.part }],
        speakers: { ...Object.fromEntries(ids.map((s) => [s, ""])), ...(m.speakers || {}) },
        transcript_text: transcriptForAi(all.segments, null, {}),
      });
      return;
    }
    const ids = [...new Set(t.segments.map((s) => s.speaker))];
    const speakers = { ...Object.fromEntries(ids.map((s) => [s, ""])), ...(m.speakers || {}) };
    await setRow(m.id, {
      status: "transcribed", error: null, transcript: t.segments, lang_detected: t.language, stt_seconds: t.seconds, speakers,
      transcript_text: transcriptForAi(t.segments, null, {}),
    });
  } catch (e) {
    console.error("transcribe", m.id, e);
    const msg = e instanceof StepError ? e.message : "Transcription failed: " + (e instanceof Error ? e.message : String(e));
    await setRow(m.id, { status: "failed", error: append ? `The added recording (part ${append.part}): ${msg}` : msg });
  }
}

/** Online interview: the user's mic and the call's sound are transcribed side by side and put on one timeline. */
async function transcribeInterview(m: Meeting, opts: { language?: string; speakers?: number }) {
  const url = async (path: string) => {
    const r = await db.storage.from("meetings").createSignedUrl(path, 3600);
    if (r.error || !r.data) throw new StepError("A recording file was not found in storage.");
    return r.data.signedUrl;
  };
  const [mic, call] = await Promise.all([
    url(m.audio_path!).then((u) => transcribe(u, { language: opts.language, speakers: 1 })),
    url(m.guest_audio_path!).then((u) => transcribe(u, { language: opts.language })),
  ]);
  const segments = mergeTracks(mic.segments, call.segments, (m.guest_offset_ms || 0) / 1000);
  if (!segments.length) throw new StepError("No speech was found in the recordings.");
  const guests = [...new Set(segments.filter((s) => s.track === "guest").map((s) => s.speaker))];
  const one = m.kind === "interview" && guests.length === 1;      // one voice on an interview call is the interviewee
  const speakers: Record<string, string> = { me: "Me", ...Object.fromEntries(guests.map((g) => [g, one ? m.interviewee || "" : ""])), ...(m.speakers || {}) };
  await setRow(m.id, {
    status: "transcribed", error: null, transcript: segments, lang_detected: call.language || mic.language,
    stt_seconds: mic.seconds + call.seconds, speakers, transcript_text: transcriptForAi(segments, null, speakers),
  });
}

// ---------------------------------------------------------------- summary in parts
// "analyse" starts the parts; each part is its own call to this function ("part"), so each has the full
// server time limit. The strategy part starts the plan when it is done. The part that finishes last puts
// everything together.
const FN_URL = `${env("SUPABASE_URL")}/functions/v1/meeting-assistant`;

async function jobUpdate(id: string, part: string, job: Record<string, unknown>, reset = false): Promise<Jobs> {
  const r = await db.rpc("meeting_job_update", { p_id: id, p_part: part, p_job: job, p_reset: reset });
  if (r.error) throw new Error("job update: " + r.error.message);
  return (r.data || {}) as Jobs;
}

const info = (m: Meeting): MeetingInfo => ({
  client: m.client_name, title: m.title, date: m.meeting_date, context: m.context || "",
  // an interview without its own agenda is measured against its questions
  agenda: m.agenda || (m.kind === "interview" ? (m.questions || []).join("\n") : ""), speakers: m.speakers || {},
  notes: m.notes_in_summary ? m.notes || "" : "",          // "My notes" only when the user ticked "Use these notes in the summary"
});
// for an audio meeting the speaker turns are used (with the names you gave); for a text meeting the pasted text
const linesOf = (m: Meeting) => numberedTranscript(m.source === "audio" ? m.transcript : null, m.transcript_text, m.speakers || {}, m.line_speakers || {});

/** Queues a part and calls this function for it. The call answers at once; the part runs in its own call. */
async function startPart(jwt: string, id: string, part: string): Promise<Jobs> {
  let jobs = await jobUpdate(id, part, { status: "queued", started_at: new Date().toISOString(), error: null });
  try {
    const r = await fetch(FN_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "part", meeting_id: id, part }),
    });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  } catch (e) {
    console.error("start part", id, part, e);
    jobs = await jobUpdate(id, part, { status: "failed", error: "Could not start this part. Try again." });
  }
  return jobs;
}

async function runPart(m: Meeting, part: string, jwt: string) {
  const kind = kindOf(part), t = linesOf(m), lang = m.out_lang;
  let jobs = await jobUpdate(m.id, part, { status: "running", started_at: new Date().toISOString(), error: null });
  try {
    let system: string, user: string;
    if (kind === "analysis") {
      const { from = 1, to = t.weights.length } = jobOf(jobs, part);
      system = systemPrompt("analysis", lang, { from, to });
      user = userMessage({ ...info(m), notes: "" }, t.text.split("\n").slice(from - 1, to).join("\n"));   // the analysis tags lines only
    } else if (kind === "plan") {
      const areas = ((jobOf(jobs, "strategy").result?.focus_areas || []) as Record<string, unknown>[]).map((a) => ({
        name: a.name, priority: a.priority, objective: a.objective,
        steps: ((a.steps || []) as Record<string, unknown>[]).map((s) => `${s.step} (${s.owner}, ${s.timeline})`),
      }));
      system = systemPrompt("plan", lang);
      user = userMessage(info(m), t.text, `\nWORK AREAS (from the strategy):\n${JSON.stringify(areas)}\n`);
    } else if (kind === "interview") {
      system = systemPrompt("interview", lang);
      user = userMessage(info(m), t.text, interviewBlock(m));
    } else {
      system = systemPrompt(kind, lang);
      user = userMessage(info(m), t.text);
    }
    const out = await runAiPart(kind, system, user);
    jobs = await jobUpdate(m.id, part, {
      status: "done", finished_at: new Date().toISOString(), result: out.result,
      input_tokens: out.input_tokens, output_tokens: out.output_tokens, model: out.model,
    });
    if (part === "strategy") jobs = await startPart(jwt, m.id, "plan");
  } catch (e) {
    console.error("part", m.id, part, e);
    jobs = await jobUpdate(m.id, part, { status: "failed", error: e instanceof StepError ? e.message : (e instanceof Error ? e.message : String(e)) });
    if (part === "strategy") jobs = await jobUpdate(m.id, "plan", { status: "failed", error: "Waits for the strategy." });
  }
  await finish(m, jobs, t);
}

/** After every part: when all are done, put the result together; when nothing runs any more and a part failed, say so. */
async function finish(m: Meeting, jobs: Jobs, t: ReturnType<typeof linesOf>) {
  const state = overall(jobs);
  if (state === "running") return;
  if (state === "done") {
    const out = assemble(jobs, t.weights, t.basis);
    await setRow(m.id, { status: "done", error: null, summary: out.result, model: out.model, input_tokens: out.input_tokens, output_tokens: out.output_tokens });
  } else {
    await setRow(m.id, { status: "failed", error: failureText(jobs) });
  }
}

function background(p: Promise<unknown>) {
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(p); else p.catch(console.error);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "Use POST." }, 405);
  try {
    const me = await whoAmI(req);
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const body = await req.json().catch(() => ({})) as { action?: string; meeting_id?: string; language?: string; speakers?: number; part?: string; only_failed?: boolean; append_path?: string; designation?: string; jd?: string; company?: string; count?: number; out_lang?: string };

    // suggested questions for an interview that may not be saved yet: one quick call to Claude, answered at once
    if (body.action === "suggest_questions") {
      const designation = String(body.designation || "").slice(0, 200), jd = String(body.jd || "").slice(0, 20000);
      if (!designation.trim() && !jd.trim()) throw new HttpError(400, "Write the designation or the job description first.");
      const count = Math.min(Math.max(Number(body.count) || 10, 3), 25);
      const out = await runAiPart("questions", systemPrompt("questions", String(body.out_lang || "hinglish")),
        questionsRequest({ designation, jd, company: String(body.company || "").slice(0, 200), count }));
      return json(req, { questions: ((out.result.questions || []) as string[]).slice(0, count), model: out.model });
    }

    const m = await load(String(body.meeting_id || ""), me.id);

    if (body.action === "transcribe") {
      if (transcribing(m) || anyRunning(m.jobs)) throw new HttpError(409, "This meeting is already being processed.");
      if (m.source !== "audio" || !m.audio_path) throw new HttpError(400, "This meeting has no recording.");
      if (!m.audio_path.startsWith(me.id + "/")) throw new HttpError(403, "Wrong file.");
      if (m.guest_audio_path && !new RegExp(`^${me.id}/${m.id}-guest\\.[a-z0-9]{2,4}$`).test(m.guest_audio_path)) throw new HttpError(403, "Wrong file.");
      // a recording added to a meeting that already has a transcript: <user>/<meeting>-p<part>.<ext>
      let append: { path: string; part: number } | undefined;
      if (body.append_path) {
        const part = (m.extra_audio || []).length + 2;
        if (!m.transcript?.length) throw new HttpError(400, "Make the transcript of the first recording first.");
        if (!new RegExp(`^${me.id}/${m.id}-p${part}\\.[a-z0-9]{2,4}$`).test(body.append_path)) throw new HttpError(403, "Wrong file.");
        append = { path: body.append_path, part };
      }
      const language = /^[a-z]{2,3}$/i.test(body.language || "") ? body.language!.toLowerCase() : undefined;
      const speakers = Number.isInteger(body.speakers) ? Number(body.speakers) : undefined;
      await setRow(m.id, { status: "transcribing", error: null });
      background(runTranscribe(m, { language, speakers }, append));
      return json(req, { ok: true, status: "transcribing", stt_model: CFG.sttModel() });
    }

    if (body.action === "analyse") {
      if (transcribing(m) || anyRunning(m.jobs)) throw new HttpError(409, "This meeting is already being processed.");
      const hasText = m.source === "audio" ? !!m.transcript?.length : !!(m.transcript_text || "").trim();
      if (!hasText) throw new HttpError(400, m.source === "audio" ? "Make the transcript first." : "Paste the meeting notes or transcript first.");
      const lines = linesOf(m).weights.length;
      const plan = partsToRun(m.jobs, lines, !!body.only_failed, Date.now(), m.kind);
      if (plan.reset) {
        const init: Record<string, unknown> = { _parts: partList(lines, m.kind) };
        analysisRanges(lines).forEach((r, i) => (init[`analysis_${i + 1}`] = { from: r.from, to: r.to }));
        await jobUpdate(m.id, "_all", init, true);
      }
      await setRow(m.id, { status: "analysing", error: null });
      await Promise.all(plan.run.map((p) => startPart(jwt, m.id, p)));
      return json(req, { ok: true, status: "analysing", parts: plan.run, model: CFG.model() });
    }

    if (body.action === "part") {
      const part = String(body.part || "");
      if (!(m.jobs?._parts || []).includes(part)) throw new HttpError(400, "Unknown part.");
      background(runPart(m, part, jwt));
      return json(req, { ok: true, part });
    }

    throw new HttpError(400, "Unknown action.");
  } catch (e) {
    if (e instanceof HttpError) return json(req, { error: e.message }, e.status);
    if (e instanceof StepError) return json(req, { error: e.message }, 502);     // e.g. Claude refused or was busy
    console.error(e);
    return json(req, { error: "Server error. Please try again." }, 500);
  }
});
