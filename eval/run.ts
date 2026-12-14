import { DEV, FRESH, HELD_OUT, NOISE } from "../src/eval/golden";
import { CONFIGS, nullTest, pct, score, type Score } from "../src/eval/metrics";
import { runBreakIt } from "../src/core/analyze";
import { SAMPLES } from "../src/core/samples";

const which = process.argv[2] ?? "all"; // dev | held | fresh | all
const show = (title: string, items: typeof DEV) => {
  console.log(`\n${title}  (${items.length} requests × 9 decisions = ${items.length * 9} cells)  [SIMULATED: hand-made, AI-authored]`);
  const rows: Score[] = CONFIGS.map((c) => score(items, c));
  console.log("config".padEnd(36), "agree".padStart(7), "falseConf".padStart(10), "confPrec".padStart(9), "confRecall".padStart(11), "unsupported".padStart(12), "inventedConf".padStart(13));
  for (const r of rows) {
    console.log(
      r.config.padEnd(36),
      pct(r.agree, r.cells).padStart(7),
      String(r.falseConfirmed).padStart(10),
      pct(r.confirmedHit, r.predictedConfirmed).padStart(9),
      pct(r.confirmedHit, r.goldConfirmed).padStart(11),
      String(r.unsupportedLines).padStart(12),
      `${r.inventedConfirmed}/${r.inventedTotal}`.padStart(13),
    );
  }
  const full = rows[0] as Score;
  if (full.misses.length) {
    console.log("\nMisses of the full app (gold vs got):");
    for (const m of full.misses) console.log("  ", m.id.padEnd(16), m.decision.padEnd(11), "gold", m.gold.padEnd(10), "got", m.got);
  }
};

if (which === "all" || which === "dev") show("DEV SET (rules were tuned on this)", DEV);
if (which === "all" || which === "held") show("HELD-OUT SET (seen once, then rules were widened: no longer clean)", HELD_OUT);
if (which === "all" || which === "fresh") show("FRESH SET (first run saved in eval/results/fresh-first-run.txt; rules touched slightly afterwards)", FRESH);

const n = nullTest(NOISE);
console.log(`\nNULL TEST: ${n.texts} noise texts -> ${n.linesFound} brief lines found, ${n.allMissing}/${n.texts} all-missing`);
let blocked = 0;
let total = 0;
for (const s of SAMPLES) {
  const r = runBreakIt(s.text);
  blocked += r.blocked;
  total += r.total;
  console.log(`BREAK-IT ${s.id}: ${r.blocked}/${r.total} stopped, brief identical: ${r.identical}`);
}
console.log(`BREAK-IT total: ${blocked}/${total}`);

// ---- Round 3: answer-back, conflict flags, change-request check (all SIMULATED, written by the engine's author) ----
import { runChangeEval, runConflictEval, runReplyEval } from "../src/eval/round3";
if (which === "all" || which === "round3") {
  const r = runReplyEval();
  console.log("\nROUND 3 · ANSWER-BACK LOOP  [SIMULATED]");
  console.log(`  concrete answers (numbered): ${r.good.filled}/${r.good.total} filled their own decision, ${r.good.leaked} changed another decision`);
  console.log(`  concrete answers (labelled): ${r.labelled.filled}/${r.labelled.total} filled their own decision`);
  console.log(`  vague / non-answers: ${r.vague.confirmed}/${r.vague.total} became Confirmed, ${r.vague.stillOpen}/${r.vague.total} left the decision open`);
  for (const m of [...r.good.misses, ...r.good.leaks, ...r.vague.confirmedList]) console.log("   MISS", m);
  const c = runConflictEval();
  console.log("ROUND 3 · CONFLICT FLAGS  [SIMULATED]");
  console.log(`  known contradictions flagged: ${c.flagged.hit}/${c.flagged.total} ${c.flagged.misses.join(" ")}`);
  console.log(`  legit look-alikes flagged: ${c.legit.falseFlags}/${c.legit.total} ${c.legit.list.join(" ")}`);
  console.log(`  labelled requests (DEV+HELD-OUT+FRESH) flagged: ${c.labelled.falseFlags}/${c.labelled.total} ${c.labelled.list.join(" ")}`);
  console.log(`  contradictions still flagged after a settling reply: ${c.settled.stillFlagged}/${c.settled.total}`);
  const k = runChangeEval();
  console.log("ROUND 3 · CHANGE-REQUEST CHECK  [SIMULATED]");
  console.log(`  asks marked correctly: ${k.right}/${k.expected} ${k.wrong.join(" | ")}`);
  console.log(`  neutral messages (thanks, repeat of the brief, no ask) that changed scope: ${k.neutralFlags}/${k.neutralTotal}`);
}
