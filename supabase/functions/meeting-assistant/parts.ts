// Which parts make up a summary, which of them to run, whether all are finished, and how to put their
// results together. No calls to Claude or the database here, so it can be tested on its own.
import { computeStats, normalise, RESULT_SCHEMA, type Schema } from "./analyse.ts";

export const ANALYSIS_LINES = 200;          // transcript lines per analysis part
export const JOB_STALE_MS = 3 * 60_000;     // a part "running" longer than this was cut off by the server

export type JobStatus = "queued" | "running" | "done" | "failed";
export type Job = {
  status?: JobStatus; started_at?: string; finished_at?: string; error?: string | null;
  result?: Record<string, unknown>; input_tokens?: number; output_tokens?: number; model?: string;
  from?: number; to?: number;
};
export type Jobs = Record<string, unknown> & { _parts?: string[] };
export type PartState = "waiting" | "queued" | "running" | "done" | "failed" | "stuck";

export const jobOf = (jobs: Jobs | null | undefined, part: string): Job => ((jobs || {})[part] as Job) || {};

/** Line ranges of the analysis parts: about ANALYSIS_LINES each, in pieces of near-equal size. */
export function analysisRanges(lines: number, size = ANALYSIS_LINES): { from: number; to: number }[] {
  if (lines <= 0) return [];
  const n = Math.ceil(lines / size), each = Math.ceil(lines / n), out = [];
  for (let from = 1; from <= lines; from += each) out.push({ from, to: Math.min(lines, from + each - 1) });
  return out;
}

/** A meeting: summary, strategy, plan. An interview: the interview report. Both: the analysis pieces. */
export function partList(lines: number, kind = "meeting"): string[] {
  const main = kind === "interview" ? ["interview"] : ["summary", "strategy", "plan"];
  return [...main, ...analysisRanges(lines).map((_, i) => `analysis_${i + 1}`)];
}

export function partState(job: Job, now = Date.now()): PartState {
  const s = job.status;
  if (!s) return "waiting";
  if ((s === "queued" || s === "running") && now - Date.parse(job.started_at || "") > JOB_STALE_MS) return "stuck";
  return s;
}

export const anyRunning = (jobs: Jobs | null | undefined, now = Date.now()) =>
  (jobs?._parts || []).some((p) => ["queued", "running"].includes(partState(jobOf(jobs, p), now)));

/** done: every part finished well; running: something is still working; failed: nothing works and something failed or got stuck. */
export function overall(jobs: Jobs | null | undefined, now = Date.now()): "done" | "running" | "failed" {
  const parts = jobs?._parts || [];
  if (!parts.length) return "failed";
  const st = Object.fromEntries(parts.map((p) => [p, partState(jobOf(jobs, p), now)]));
  if (parts.every((p) => st[p] === "done")) return "done";
  if (parts.some((p) => st[p] === "queued" || st[p] === "running")) return "running";
  return "failed";
}

/** What to start. A full run starts all parts again; "only failed" keeps the finished ones. The plan is started
    by the strategy part when it finishes, so it is started here only when the strategy is already done. */
export function partsToRun(jobs: Jobs | null | undefined, lines: number, onlyFailed: boolean, now = Date.now(), kind = "meeting"): { reset: boolean; run: string[] } {
  const wanted = partList(lines, kind);
  const same = jobs?._parts && jobs._parts.length === wanted.length && wanted.every((p, i) => jobs._parts![i] === p);
  if (!onlyFailed || !same) return { reset: true, run: wanted.filter((p) => p !== "plan") };
  const notDone = wanted.filter((p) => partState(jobOf(jobs, p), now) !== "done");
  const strategyDone = !notDone.includes("strategy");
  return { reset: false, run: notDone.filter((p) => p !== "plan" || strategyDone) };
}

const LABEL: Record<string, string> = { summary: "Summary", strategy: "Strategy", plan: "Plan", interview: "Interview report" };
export const partLabel = (p: string) => LABEL[p] || p.replace("analysis_", "Analysis ");

export function failureText(jobs: Jobs, now = Date.now()): string {
  return (jobs._parts || []).map((p) => {
    const j = jobOf(jobs, p), st = partState(j, now);
    if (st === "failed") return `${partLabel(p)}: ${j.error || "failed"}`;
    if (st === "stuck") return `${partLabel(p)}: stopped (took too long)`;
    return "";
  }).filter(Boolean).join(" · ") || "Something went wrong.";
}

/** Puts the finished parts together into the shape the page reads, with the agenda and tone numbers. */
export function assemble(jobs: Jobs, weights: number[], basis: "time" | "text") {
  const parts = jobs._parts || [];
  const r = (p: string) => jobOf(jobs, p).result || {};
  const s = r("summary"), iv = r("interview").interview as { overall?: { mood?: string } } | undefined, analysis = parts.filter((p) => p.startsWith("analysis_"))
    .sort((a, b) => Number(a.slice(9)) - Number(b.slice(9))).map(r);
  const flat = (k: string) => analysis.flatMap((a) => (Array.isArray(a[k]) ? a[k] as unknown[] : []));
  const result = normalise({
    summary: s.summary,
    follow_up_message: s.follow_up_message,
    focus_areas: r("strategy").focus_areas,
    plan: r("plan").plan,
    interview: iv,
    analysis: {
      agenda_items: s.agenda_items, tone_note: s.tone_note ?? iv?.overall?.mood,
      blocks: flat("blocks"), positive_moments: flat("positive_moments"), negative_moments: flat("negative_moments"),
    },
  }, RESULT_SCHEMA as Schema) as { analysis: { blocks: Parameters<typeof computeStats>[0] }; stats?: unknown };
  result.stats = computeStats(result.analysis.blocks, weights, basis);
  const sum = (k: "input_tokens" | "output_tokens") => parts.reduce((a, p) => a + (jobOf(jobs, p)[k] || 0), 0);
  return { result, input_tokens: sum("input_tokens"), output_tokens: sum("output_tokens"), model: jobOf(jobs, "summary").model || jobOf(jobs, "interview").model || "" };
}
