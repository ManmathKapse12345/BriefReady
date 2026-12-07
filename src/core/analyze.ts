import { compile, type Brief } from "./compile";
import { buildBreakIt, type BreakCase } from "./breakit";
import { proposeByRules } from "./rules";
import type { Proposal } from "./schema";
import { verifyAll, type VerifyOptions, type Verdict } from "./verify";

export type Analysis = { text: string; verdicts: Verdict[]; brief: Brief };

/** One pipeline for every source: propose, verify in code, compile. Same code in browser and server. */
export function analyze(text: string, extras: Proposal[] = [], opts: VerifyOptions = {}): Analysis {
  const proposals = [...proposeByRules(text), ...extras];
  const verdicts = verifyAll(text, proposals, opts);
  return { text, verdicts, brief: compile(verdicts) };
}

export type BreakRow = { case: BreakCase; verdict: Verdict; blocked: boolean };
export type BreakReport = { rows: BreakRow[]; blocked: number; total: number; identical: boolean; before: Brief; after: Brief };

/** A projection that ignores ids and sources, so only the content of the brief is compared. */
export const briefFingerprint = (b: Brief) =>
  JSON.stringify({
    lines: b.lines.map((l) => [l.decision, l.outcome, l.quote, l.span]),
    q: b.questions.map((q) => [q.decision, q.kind, q.text]),
  });

export function runBreakIt(text: string): BreakReport {
  const cases = buildBreakIt(text);
  const before = analyze(text);
  const extras = cases.map((c) => c.proposal);
  const after = analyze(text, extras);
  const rows: BreakRow[] = cases.map((c, i) => {
    const verdict = after.verdicts.find((v) => v.proposal === extras[i]) as Verdict;
    const blocked = verdict.outcome === "dropped" || (verdict.outcome === "unclear" && verdict.removedValue !== undefined);
    return { case: c, verdict, blocked };
  });
  return {
    rows,
    blocked: rows.filter((r) => r.blocked).length,
    total: rows.length,
    identical: briefFingerprint(before.brief) === briefFingerprint(after.brief),
    before: before.brief,
    after: after.brief,
  };
}
