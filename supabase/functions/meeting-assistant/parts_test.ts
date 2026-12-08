// deno test supabase/functions/meeting-assistant/parts_test.ts
import { assertEquals } from "jsr:@std/assert@1.0.13";
import { analysisRanges, anyRunning, assemble, failureText, type Jobs, overall, partList, partsToRun, partState } from "./parts.ts";

const NOW = Date.parse("2026-11-30T12:00:00Z");
const ago = (s: number) => new Date(NOW - s * 1000).toISOString();
const done = (result: Record<string, unknown> = {}, tok = 10) => ({ status: "done", started_at: ago(60), result, input_tokens: tok, output_tokens: tok });

Deno.test("analysis is cut into pieces of near-equal size", () => {
  assertEquals(analysisRanges(372), [{ from: 1, to: 186 }, { from: 187, to: 372 }]);
  assertEquals(analysisRanges(150), [{ from: 1, to: 150 }]);
  assertEquals(analysisRanges(401).length, 3);
  assertEquals(analysisRanges(0), []);
  assertEquals(partList(372), ["summary", "strategy", "plan", "analysis_1", "analysis_2"]);
});

Deno.test("a part running longer than 3 minutes counts as stuck", () => {
  assertEquals(partState({ status: "running", started_at: ago(60) }, NOW), "running");
  assertEquals(partState({ status: "running", started_at: ago(200) }, NOW), "stuck");
  assertEquals(partState({}, NOW), "waiting");
});

Deno.test("overall: running while anything works, done when all done, failed otherwise", () => {
  const base = { _parts: ["summary", "strategy", "plan"] };
  assertEquals(overall({ ...base, summary: done(), strategy: done(), plan: { status: "queued", started_at: ago(5) } }, NOW), "running");
  assertEquals(overall({ ...base, summary: done(), strategy: done(), plan: done() }, NOW), "done");
  assertEquals(overall({ ...base, summary: done(), strategy: { status: "failed", error: "x" }, plan: { status: "failed" } }, NOW), "failed");
  assertEquals(overall({ ...base, summary: done(), strategy: { status: "running", started_at: ago(400) } }, NOW), "failed");
  assertEquals(overall({}, NOW), "failed");
  assertEquals(anyRunning({ ...base, summary: { status: "running", started_at: ago(10) } }, NOW), true);
  assertEquals(anyRunning({ ...base, summary: { status: "running", started_at: ago(400) } }, NOW), false);
});

Deno.test("full run starts every part except the plan (the strategy starts it)", () => {
  assertEquals(partsToRun({}, 372, false, NOW), { reset: true, run: ["summary", "strategy", "analysis_1", "analysis_2"] });
  assertEquals(partsToRun(null, 372, true, NOW).reset, true);       // nothing to keep: a full run
});

Deno.test("only failed: finished parts are kept, stuck ones run again, the plan only once the strategy is done", () => {
  const parts = partList(372);
  const jobs: Jobs = { _parts: parts, summary: done(), strategy: { status: "failed" }, plan: { status: "failed" }, analysis_1: done(), analysis_2: { status: "running", started_at: ago(500) } };
  assertEquals(partsToRun(jobs, 372, true, NOW), { reset: false, run: ["strategy", "analysis_2"] });
  const onlyPlan: Jobs = { _parts: parts, summary: done(), strategy: done(), plan: { status: "failed" }, analysis_1: done(), analysis_2: done() };
  assertEquals(partsToRun(onlyPlan, 372, true, NOW), { reset: false, run: ["plan"] });
  assertEquals(partsToRun(onlyPlan, 900, true, NOW).reset, true);   // the transcript changed size: start over
});

Deno.test("failure text names the parts that failed or got stuck", () => {
  const t = failureText({ _parts: ["summary", "strategy", "analysis_2"], summary: done(), strategy: { status: "failed", error: "This part took too long. Try again." }, analysis_2: { status: "running", started_at: ago(999) } }, NOW);
  assertEquals(t, "Strategy: This part took too long. Try again. · Analysis 2: stopped (took too long)");
});

Deno.test("the parts are put together in order, with the numbers and the token totals", () => {
  const jobs: Jobs = {
    _parts: ["summary", "strategy", "plan", "analysis_1", "analysis_2"],
    summary: { ...done({ summary: { headline: "H" }, follow_up_message: "Thanks", agenda_items: [{ item: "Sales", status: "covered", note: "n" }], tone_note: "Good" }), model: "claude-opus-5-5" },
    strategy: done({ focus_areas: [{ name: "Sales", priority: "high" }] }),
    plan: done({ plan: { quick_wins: ["Call"] } }),
    analysis_2: done({ blocks: [{ from: 3, to: 4, topic: "Price", on_agenda: "no", tone: "negative" }], negative_moments: ["[00:40] costly"] }),
    analysis_1: done({ blocks: [{ from: 1, to: 2, topic: "Sales", on_agenda: "yes", tone: "positive" }], positive_moments: ["[00:05] likes it"] }),
  };
  const out = assemble(jobs, [10, 10, 10, 10], "time");
  const r = out.result as any;
  assertEquals(r.summary.headline, "H");
  assertEquals(r.follow_up_message, "Thanks");
  assertEquals(r.focus_areas[0].name, "Sales");
  assertEquals(r.plan.quick_wins, ["Call"]);
  assertEquals(r.analysis.blocks.map((b: any) => b.from), [1, 3]);
  assertEquals(r.analysis.agenda_items[0].status, "covered");
  assertEquals(r.analysis.positive_moments, ["[00:05] likes it"]);
  assertEquals([r.stats.on_agenda_pct, r.stats.positive_pct, r.stats.negative_pct], [50, 50, 50]);
  assertEquals([out.input_tokens, out.output_tokens, out.model], [50, 50, "claude-opus-5-5"]);
});

Deno.test("an interview is the interview report and the analysis, put together with its mood", () => {
  assertEquals(partList(150, "interview"), ["interview", "analysis_1"]);
  assertEquals(partsToRun({}, 150, false, NOW, "interview"), { reset: true, run: ["interview", "analysis_1"] });
  const out = assemble({
    _parts: ["interview", "analysis_1"],
    interview: { ...done({ interview: { answers: [{ q: 1, question: "Department?", answer_summary: "Sales" }], overall: { mood: "Open" } } }), model: "claude-sonnet-5-5" },
    analysis_1: done({ blocks: [{ from: 1, to: 1, topic: "Sales", on_agenda: "yes", tone: "neutral" }] }),
  }, [5], "time");
  const r = out.result as any;
  assertEquals(r.interview.answers[0].answer_summary, "Sales");
  assertEquals(r.analysis.tone_note, "Open");
  assertEquals(out.model, "claude-sonnet-5-5");
});
