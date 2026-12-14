import { DECISION_IDS, DECISIONS } from "@/core/decisions";
import { parseFeedback } from "@/core/feedback";

const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "n/a");

/** Turns the testers' pasted files into the report. Counts only; it never scores a tester. */
export function tallyFeedback(files: { name: string; raw: string }[]): string {
  let testers = 0, examples = 0;
  const rejected: string[] = [];
  const blocks = files.flatMap((f) => {
    const r = parseFeedback(f.raw);
    examples += r.examples;
    for (const x of r.rejected) rejected.push(`${f.name} (block at row ${x.at}): ${x.reason}`);
    if (r.blocks.length) testers++;
    return r.blocks;
  });

  const lines = blocks.flatMap((b) => b.lines).filter((l) => l.rating !== "unrated");
  const right = lines.filter((l) => l.rating === "right").length;
  const wrongConfirmed = lines.filter((l) => l.rating === "wrong" && l.outcome === "confirmed");
  const missing = blocks.flatMap((b) => b.missing);
  const qs = blocks.flatMap((b) => b.questions).filter((q) => q.rating !== "unrated");
  const n = blocks.length;

  const out = [
    `REAL-PEOPLE TEST  MEASURED: tallied by scripts/tally-feedback.ts from the testers' own result blocks. n = ${n} request${n === 1 ? "" : "s"} from ${testers} tester${testers === 1 ? "" : "s"}.`,
  ];
  if (n < 10) out.push("Too few to generalise: under 10 requests.");
  out.push(
    "",
    `Lines rated: ${lines.length} (Right ${right}, Wrong ${lines.length - right}); share Right ${pct(right, lines.length)}`,
    `Lines rated Wrong while the app said Confirmed: ${wrongConfirmed.length}`,
    `Decisions the app called Missing: ${missing.length}; the tester said "it missed something" on ${missing.filter((m) => m.missed).length}`,
    `Questions rated: ${qs.length}; Useful ${qs.filter((q) => q.rating === "useful").length} (${pct(qs.filter((q) => q.rating === "useful").length, qs.length)})`,
    "",
    "Per decision (rated lines: Right / Wrong, of which Wrong while Confirmed; Missing then missed):",
  );
  for (const d of DECISION_IDS) {
    const ls = lines.filter((l) => l.decision === d);
    const ms = missing.filter((m) => m.decision === d);
    if (!ls.length && !ms.length) continue;
    const w = ls.filter((l) => l.rating === "wrong");
    out.push(`  ${DECISIONS[d].short.padEnd(12)} ${ls.length - w.length} / ${w.length}, ${w.filter((l) => l.outcome === "confirmed").length} while Confirmed; missed ${ms.filter((m) => m.missed).length} of ${ms.length}`);
  }
  const notes = [
    ...wrongConfirmed.map((l) => `Wrong while Confirmed, ${DECISIONS[l.decision].short}: ${l.note || "(no note)"}`),
    ...lines.filter((l) => l.rating === "wrong" && l.outcome === "unclear").map((l) => `Wrong while Unclear, ${DECISIONS[l.decision].short}: ${l.note || "(no note)"}`),
    ...missing.filter((m) => m.missed).map((m) => `Missed, ${DECISIONS[m.decision].short}: ${m.note || "(no note)"}`),
    ...blocks.filter((b) => b.note).map((b) => `Note: ${b.note}`),
  ];
  out.push("", "Notes, as the testers wrote them:", ...(notes.length ? notes.map((x) => `  - ${x}`) : ["  (none)"]));
  out.push("", `Skipped EXAMPLE blocks: ${examples}. Rejected blocks: ${rejected.length}`, ...rejected.map((r) => `  - ${r}`));
  return out.join("\n") + "\n";
}
