/**
 * Scores the engine on eval/hinglish/requests.json: 20 Hinglish (Roman script) requests written by a separate agent
 * that did not read the engine. Labels SIMULATED, scores MEASURED. Run: npx tsx eval/hinglish-run.ts
 */
import { readFileSync } from "node:fs";
import { analyze } from "../src/core/analyze";
import { DECISION_IDS } from "../src/core/decisions";

type S = "C" | "U" | "M";
const reqs = JSON.parse(readFileSync("eval/hinglish/requests.json", "utf8")) as { id: string; text: string; expect: Record<string, S> }[];
const code = (s: string): S => (s === "confirmed" ? "C" : s === "unclear" ? "U" : "M");
let cells = 0, agree = 0, wrong = 0, goldC = 0, hitC = 0, predC = 0;
const misses: string[] = [];
for (const r of reqs) {
  const st = analyze(r.text).brief.status;
  for (const d of DECISION_IDS) {
    const gold = r.expect[d]; if (!gold) continue;
    const got = code(st[d]); cells++;
    if (got === gold) agree++; if (gold === "C") goldC++; if (got === "C") predC++;
    if (got === "C" && gold === "C") hitC++;
    if (got === "C" && gold !== "C") wrong++;
    if (got !== gold) misses.push(`  ${r.id} ${d.padEnd(11)} gold ${gold} got ${got}${got === "C" ? "   <- WRONGLY CONFIRMED" : ""}`);
  }
}
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(0)}%` : "n/a");
console.log(`HINGLISH SET  labels SIMULATED (20 requests by a separate AI agent that did not read the engine); scores MEASURED, rules-only`);
console.log(`  agreement ${agree}/${cells} (${pct(agree, cells)}), wrongly Confirmed ${wrong}`);
console.log(`  Confirmed precision ${hitC}/${predC} (${pct(hitC, predC)}), recall ${hitC}/${goldC} (${pct(hitC, goldC)})`);
console.log(`\nEVERY MISS (${misses.length})\n${misses.join("\n")}`);
