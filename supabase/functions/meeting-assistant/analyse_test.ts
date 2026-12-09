// deno test supabase/functions/meeting-assistant/analyse_test.ts
import { assertEquals } from "jsr:@std/assert@1.0.13";
import { RESULT_SCHEMA, toSegments, transcriptForAi } from "./analyse.ts";

Deno.test("words become speaker turns", () => {
  const w = (text: string, start: number, speaker_id: string, type = "word") => ({ text, start, end: start + 0.4, speaker_id, type });
  const segs = toSegments([
    w("Namaste", 0, "speaker_0"), w(" ", 0.4, "speaker_0", "spacing"), w("ji", 0.5, "speaker_0"),
    w("Haan", 1.2, "speaker_1"), w(" ", 1.6, "speaker_1", "spacing"), w("boliye", 1.7, "speaker_1"),
    w("(laughs)", 2.5, "speaker_1", "audio_event"),
    w("Sales", 6, "speaker_1"),            // same speaker after a long pause: a new turn
  ], "");
  assertEquals(segs.map((s) => [s.speaker, s.text]), [["speaker_0", "Namaste ji"], ["speaker_1", "Haan boliye"], ["speaker_1", "Sales"]]);
});

Deno.test("no words: the plain text is used", () => {
  assertEquals(toSegments([], " hello "), [{ speaker: "speaker_0", start: 0, end: 0, text: "hello" }]);
});

Deno.test("speaker names and times go into the AI transcript", () => {
  const t = transcriptForAi([{ speaker: "speaker_0", start: 65, end: 70, text: "Hi" }, { speaker: "speaker_1", start: 3700, end: 3701, text: "Ok" }], null, { speaker_0: "Me" });
  assertEquals(t, "[01:05] Me: Hi\n[1:01:40] speaker_1: Ok");
  assertEquals(transcriptForAi(null, " pasted notes ", {}), "pasted notes");
});

Deno.test("schema: every object lists all its fields as required and allows no others", () => {
  const walk = (s: Record<string, unknown>): void => {
    if (s.type === "object") {
      assertEquals(s.additionalProperties, false);
      assertEquals([...(s.required as string[])].sort(), Object.keys(s.properties as object).sort());
      Object.values(s.properties as Record<string, Record<string, unknown>>).forEach(walk);
    }
    if (s.type === "array") walk(s.items as Record<string, unknown>);
  };
  walk(RESULT_SCHEMA as Record<string, unknown>);
});

import { extractJson, normalise, PART_SCHEMA, shapeExample, systemPrompt } from "./analyse.ts";
type S = Parameters<typeof normalise>[1];

Deno.test("reply in ``` fences with text around it is read", () => {
  assertEquals(extractJson('Here it is:\n```json\n{"a": {"b": 1}}\n```\nDone.'), { a: { b: 1 } });
});

Deno.test("a messy reply is made to fit the shape", () => {
  const r = normalise({
    summary: { headline: "H", client_goals: "one goal", key_points: [{ topic: "T", detail: 5, extra: "x" }], action_items: null },
    focus_areas: [{ name: "Sales", priority: "HIGH", steps: [{ step: "S1", source: "maybe" }] }],
    junk: true,
  }, RESULT_SCHEMA as S) as any;
  assertEquals(r.summary.headline, "H");
  assertEquals(r.summary.overview, "");
  assertEquals(r.summary.client_goals, ["one goal"]);
  assertEquals(r.summary.key_points, [{ topic: "T", detail: "5" }]);
  assertEquals(r.summary.action_items, []);
  assertEquals(r.summary.commitments, { by_me: [], by_client: [] });
  assertEquals(r.focus_areas[0].priority, "high");
  assertEquals(r.focus_areas[0].steps[0], { step: "S1", detail: "", owner: "", timeline: "", source: "suggested" });
  assertEquals(r.plan, { phases: [], quick_wins: [], next_meeting_agenda: [] });
  assertEquals("junk" in r, false);
});

Deno.test("an empty reply still gives the full shape", () => {
  const r = normalise(null, RESULT_SCHEMA as S) as any;
  assertEquals(r.follow_up_message, "");
  assertEquals(r.focus_areas, []);
});

Deno.test("each part's prompt shows the keys of its own shape", () => {
  for (const k of ["summary", "strategy", "plan", "analysis"] as const) {
    const p = systemPrompt(k, "hinglish", { from: 201, to: 372 });
    assertEquals(p.includes(JSON.stringify(shapeExample(PART_SCHEMA[k] as S))), true, k);
  }
  assertEquals(systemPrompt("analysis", "en", { from: 201, to: 372 }).includes("from #201 to #372"), true);
  assertEquals(systemPrompt("strategy", "en").includes('"priority":"medium | high | low"'), true);
});

import { computeStats, numberedTranscript, percents } from "./analyse.ts";

Deno.test("percentages always add up to 100", () => {
  assertEquals(percents([1, 1, 1]), [34, 33, 33]);
  assertEquals(percents([0, 0]), [0, 0]);
  assertEquals(percents([3, 1]), [75, 25]);
});

Deno.test("recording: lines are numbered and weighed by speaking time", () => {
  const t = numberedTranscript([
    { speaker: "speaker_0", start: 0, end: 30, text: "Namaste" },
    { speaker: "speaker_1", start: 31, end: 91, text: "Sales" },
  ], null, { speaker_0: "Me" });
  assertEquals(t.text, "#1 [00:00] Me: Namaste\n#2 [00:31] speaker_1: Sales");
  assertEquals(t.weights, [30, 60]);
  assertEquals(t.basis, "time");
});

Deno.test("pasted text: long paragraphs are cut at sentence ends", () => {
  const long = "Ye pehla vakya hai. ".repeat(40);
  const t = numberedTranscript(null, "Short line\n" + long + "\n...", {});
  assertEquals(t.basis, "text");
  assertEquals(t.weights.length > 3, true);
  assertEquals(t.weights.every((w) => w <= 400), true);
});

Deno.test("stats: agenda share, tone share and topics come from the weights", () => {
  const s = computeStats([
    { from: 1, to: 1, topic: "Greeting", on_agenda: "no", tone: "positive" },
    { from: 2, to: 3, topic: "Sales", on_agenda: "yes", tone: "negative" },
    { from: 4, to: 4, topic: "sales", on_agenda: "yes", tone: "neutral" },
  ], [10, 30, 30, 30], "time");
  assertEquals([s.on_agenda_pct, s.off_agenda_pct], [90, 10]);
  assertEquals([s.positive_pct, s.neutral_pct, s.negative_pct], [10, 30, 60]);
  assertEquals(s.topics, [{ topic: "Sales", pct: 90, on_agenda: true }, { topic: "Greeting", pct: 10, on_agenda: false }]);
  assertEquals(s.covered_pct, 100);
  assertEquals(s.minutes, 2);
});

Deno.test("stats: overlapping, reversed and out-of-range blocks do not break the numbers", () => {
  const s = computeStats([
    { from: 3, to: 1, topic: "A", on_agenda: "yes", tone: "neutral" },
    { from: 2, to: 99, topic: "B", on_agenda: "no", tone: "neutral" },
  ], [1, 1, 1, 1], "text");
  assertEquals([s.on_agenda_pct, s.off_agenda_pct], [75, 25]);
  assertEquals(s.covered_pct, 100);
  assertEquals(s.minutes, null);
});

Deno.test("stats: nothing tagged gives zeros, not an error", () => {
  const s = computeStats([], [5, 5], "time");
  assertEquals([s.on_agenda_pct, s.positive_pct, s.covered_pct], [0, 0, 0]);
});

import { appendRecording } from "./analyse.ts";

Deno.test("an added recording goes after the transcript, with its own voice names", () => {
  const old = [{ speaker: "speaker_0", start: 0, end: 220.4, text: "pehla" }];
  const r = appendRecording(old, [{ speaker: "speaker_0", start: 1, end: 5, text: "doosra" }, { speaker: "speaker_1", start: 6, end: 9.5, text: "teesra" }], 223, 2);
  assertEquals(r.offset, 225);
  assertEquals(r.segments.slice(1), [
    { speaker: "speaker_0_p2", start: 226, end: 230, text: "doosra", part: 2 },
    { speaker: "speaker_1_p2", start: 231, end: 234.5, text: "teesra", part: 2 },
  ]);
  assertEquals(r.duration, 235);
  assertEquals(r.segments[0], old[0]);
});

import { userMessage } from "./analyse.ts";

Deno.test("a name set for one line comes before the name of its voice", () => {
  const segs = [{ speaker: "speaker_0", start: 0, end: 2, text: "a" }, { speaker: "speaker_0", start: 3, end: 5, text: "b" }];
  assertEquals(numberedTranscript(segs, null, { speaker_0: "Me" }, { "1": "Client" }).text, "#1 [00:00] Me: a\n#2 [00:03] Client: b");
});

Deno.test("voices without a name are left for Claude to work out", () => {
  const base = { client: "C", title: "", date: "2026-12-01", context: "", agenda: "" };
  assertEquals(userMessage({ ...base, speakers: { speaker_0: "Me", speaker_1: "" } }, "t").includes("speaker_0 = Me; not named: speaker_1: work out from the talk"), true);
  assertEquals(userMessage({ ...base, speakers: { speaker_0: "" } }, "t").includes("Speakers: not named (speaker_0, speaker_1, ...)"), true);
});

Deno.test("the user's own notes go in only when given, marked as not said in the meeting", () => {
  const base = { client: "C", title: "", date: "2026-12-01", context: "", agenda: "", speakers: {} };
  assertEquals(userMessage({ ...base, notes: "Budget 2 lakh" }, "t").includes("NOTES OF THE USER (their own notes, not said in the meeting):\nBudget 2 lakh"), true);
  assertEquals(userMessage({ ...base, notes: "  " }, "t").includes("NOTES OF THE USER"), false);
  assertEquals(userMessage(base, "t").includes("NOTES OF THE USER"), false);
  assertEquals(systemPrompt("strategy", "en").includes("never mark something that is only in the notes as \"discussed\""), true);
});

import { interviewBlock, mergeTracks } from "./analyse.ts";

Deno.test("interview: mic and call go on one timeline, the call starting later", () => {
  const r = mergeTracks([{ speaker: "speaker_0", start: 1, end: 4, text: "Aapka department kya hai?" }],
    [{ speaker: "speaker_0", start: 3, end: 8, text: "Main sales mein hun" }], 2.5);
  assertEquals(r.map((s) => [s.speaker, s.start, s.track]), [["me", 1, "mic"], ["guest_speaker_0", 5.5, "guest"]]);
});

Deno.test("interview: the call heard again by the mic (no earphones) is dropped, own words are kept", () => {
  const r = mergeTracks([
    { speaker: "speaker_0", start: 0, end: 3, text: "Pichhle mahine sales kaisi rahi?" },
    { speaker: "speaker_0", start: 10.2, end: 13.8, text: "sales thodi kam rahi Diwali ke baad" },   // echo of the call
    { speaker: "speaker_1", start: 20, end: 22, text: "Achha, aur staff?" },
  ], [{ speaker: "speaker_0", start: 10, end: 14, text: "Sales thodi kam rahi Diwali ke baad, customer kam aaye" }], 0);
  assertEquals(r.map((s) => `${s.speaker}: ${s.text}`), [
    "me: Pichhle mahine sales kaisi rahi?",
    "guest_speaker_0: Sales thodi kam rahi Diwali ke baad, customer kam aaye",
    "me: Achha, aur staff?",
  ]);
});

Deno.test("interview: questions go to Claude with the times they were asked", () => {
  const b = interviewBlock({ interviewee: "Ramesh", interviewee_role: "Sales", questions: ["Department?", "Problems?"], question_marks: [{ i: 0, t: 2 }, { i: 1, t: 95 }, { i: 1, t: 610 }] });
  assertEquals(b, "\nINTERVIEWEE: Ramesh (Sales)\nJOB DESCRIPTION: - (none given)\nQUESTIONS (with the time each was asked, when marked):\n1. [00:02] Department?\n2. [01:35], [10:10] Problems?\n");
  assertEquals(systemPrompt("interview", "hi").includes("Do not give a percentage, score or a hire / reject verdict"), true);
});

import { questionsRequest } from "./analyse.ts";

Deno.test("interview with a JD: the JD goes to Claude, and the report asks for a fit per requirement", () => {
  const b = interviewBlock({ interviewee: "Ramesh", interviewee_role: "Store Manager", questions: ["Team?"], question_marks: [], jd: "Lead a team of 10. Keep stock right." });
  assertEquals(b.includes("JOB DESCRIPTION (for Store Manager):\nLead a team of 10. Keep stock right.\n"), true);
  assertEquals(interviewBlock({ interviewee: "R", interviewee_role: "", questions: [], question_marks: [] }).includes("JOB DESCRIPTION: - (none given)"), true);
  const p = systemPrompt("interview", "hi");
  assertEquals(p.includes('"fit":"not_asked | good | partial | weak"'), true);
  assertEquals(p.includes("Never judge on age, gender, religion, caste"), true);
});

Deno.test("an odd fit value from Claude becomes not_asked, never a better fit", () => {
  const r = normalise({ jd_fit: [{ requirement: "Team", fit: "EXCELLENT" }] }, PART_SCHEMA.interview.properties.interview as S) as any;
  assertEquals(r.jd_fit[0].fit, "not_asked");
});

Deno.test("interview without a JD: the prompt asks for a draft JD of the job, and a missing one comes back empty", () => {
  const p = systemPrompt("interview", "hinglish");
  assertEquals(p.includes("If NO job description is given: jd_draft"), true);
  assertEquals(p.includes("It describes the job, not this candidate"), true);
  const r = normalise({ jd_draft: { title: "Cashier", responsibilities: "Billing" } }, PART_SCHEMA.interview.properties.interview as S) as any;
  assertEquals(r.jd_draft, { title: "Cashier", purpose: "", responsibilities: ["Billing"], skills: [], experience: "", notes: [] });
  const none = normalise({}, PART_SCHEMA.interview.properties.interview as S) as any;
  assertEquals(none.jd_draft.title, "");
});

Deno.test("suggested questions: the request carries the designation, the JD and the number", () => {
  assertEquals(questionsRequest({ designation: "Store Manager", jd: "Lead the team", company: "CMS", count: 8 }), "DESIGNATION: Store Manager\nCOMPANY: CMS\nNUMBER OF QUESTIONS: 8\n\nJOB DESCRIPTION:\nLead the team");
  const p = systemPrompt("questions", "hinglish");
  assertEquals(p.startsWith("You are a senior HR consultant"), true);
  assertEquals(p.includes('{"questions":["..."]}'), true);
});
