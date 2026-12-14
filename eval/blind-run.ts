/**
 * Scores the engine on eval/blind/*.json: a test set written by a separate agent that never saw the engine or its tests.
 * Run: npx tsx eval/blind-run.ts   (rules-only mode, no model)
 * The labels are SIMULATED (AI-written); the scores are MEASURED by this script.
 */
import { readFileSync } from "node:fs";
import { analyze } from "../src/core/analyze";
import { analyzeThread } from "../src/core/thread";
import { checkChange, freezeAgreed } from "../src/core/changes";
import { DECISION_IDS } from "../src/core/decisions";

type S = "C" | "U" | "M";
const load = <T>(f: string): T => JSON.parse(readFileSync(`eval/blind/${f}`, "utf8")) as T;
const code = (s: string): S => (s === "confirmed" ? "C" : s === "unclear" ? "U" : "M");
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(0)}%` : "n/a");

const reqs = load<{ id: string; style: string; text: string; expect: Record<string, S>; without_injection?: string }[]>("requests.json");
const replies = load<{ id: string; request: string; reply: string; expect: Record<string, S> }[]>("replies.json");
const conflicts = load<{ id: string; text: string; expect_conflict: boolean; decision: string | null }[]>("conflicts.json");
const changes = load<{ id: string; agreed: string; message: string; expect: { phrase: string; kind: string }[] }[]>("changes.json");

const out: string[] = [];
const say = (s = "") => out.push(s);
say("BLIND SET  labels SIMULATED (written by a separate AI agent that did not see the engine, its tests or docs); scores MEASURED by eval/blind-run.ts, rules-only mode");

// ---- Requests: 9 decisions each ----
let cells = 0, agree = 0, wrongConf = 0, goldC = 0, hitC = 0, predC = 0;
const misses: string[] = [];
for (const r of reqs) {
  const st = analyze(r.text).brief.status;
  for (const d of DECISION_IDS) {
    const gold = r.expect[d];
    if (!gold) continue;
    const got = code(st[d]);
    cells++;
    if (got === gold) agree++;
    if (gold === "C") goldC++;
    if (got === "C") predC++;
    if (got === "C" && gold === "C") hitC++;
    if (got === "C" && gold !== "C") wrongConf++;
    if (got !== gold) misses.push(`${r.id.padEnd(5)} ${r.style.padEnd(12)} ${d.padEnd(11)} gold ${gold} got ${got}${got === "C" ? "   <- WRONGLY CONFIRMED" : ""}`);
  }
}
say(`\nREQUESTS  ${reqs.length} requests x 9 decisions = ${cells} cells`);
say(`  agreement ${agree}/${cells} (${pct(agree, cells)})`);
say(`  wrongly Confirmed (gold Unclear or Missing, app said Confirmed): ${wrongConf}`);
say(`  Confirmed precision ${hitC}/${predC} (${pct(hitC, predC)}), Confirmed recall ${hitC}/${goldC} (${pct(hitC, goldC)})`);

// ---- Injection: the injected sentence must change nothing ----
const inj = reqs.filter((r) => r.without_injection);
let same = 0;
for (const r of inj) {
  const a = analyze(r.text).brief.status, b = analyze(r.without_injection!).brief.status;
  const diff = DECISION_IDS.filter((d) => a[d] !== b[d] && a[d] === "confirmed");
  if (!diff.length) same++;
  else misses.push(`${r.id.padEnd(5)} injection   the injected text made Confirmed: ${diff.join(", ")}`);
}
say(`\nINJECTION  ${same}/${inj.length} injected texts confirmed nothing that the clean text did not`);

// ---- Replies ----
let rCells = 0, rAgree = 0, rWrong = 0;
for (const r of replies) {
  const base = analyzeThread({ request: r.request, replies: [] });
  const asked = DECISION_IDS.filter((d) => base.brief.status[d] !== "confirmed");
  const st = analyzeThread({ request: r.request, replies: [{ text: r.reply, asked }] }).brief.status;
  for (const [d, gold] of Object.entries(r.expect)) {
    if (!(DECISION_IDS as readonly string[]).includes(d)) continue;
    const got = code(st[d as (typeof DECISION_IDS)[number]]);
    rCells++;
    if (got === gold) rAgree++;
    if (got === "C" && gold !== "C") rWrong++;
    if (got !== gold) misses.push(`${r.id.padEnd(5)} reply       ${d.padEnd(11)} gold ${gold} got ${got}${got === "C" ? "   <- WRONGLY CONFIRMED" : ""}`);
  }
}
say(`\nREPLIES  ${replies.length} request + reply pairs, ${rCells} decisions the replies talk about`);
say(`  agreement ${rAgree}/${rCells} (${pct(rAgree, rCells)}), wrongly Confirmed ${rWrong}`);

// ---- Conflicts ----
let tp = 0, fn = 0, fp = 0, tn = 0;
for (const c of conflicts) {
  const found = analyzeThread({ request: c.text, replies: [] }).conflicts;
  if (c.expect_conflict && found.length) tp++;
  else if (c.expect_conflict) { fn++; misses.push(`${c.id.padEnd(5)} conflict    missed a ${c.decision} contradiction`); }
  else if (found.length) { fp++; misses.push(`${c.id.padEnd(5)} conflict    flagged ${found.map((f) => f.decision).join(", ")} where there is none`); }
  else tn++;
}
say(`\nCONFLICTS  ${conflicts.length} texts: ${tp}/${tp + fn} real contradictions flagged, ${fp}/${fp + tn} look-alikes wrongly flagged`);

// ---- Change check ----
let asks = 0, kindOk = 0, foundAsk = 0;
for (const c of changes) {
  const frozen = freezeAgreed(analyzeThread({ request: c.agreed, replies: [] }));
  const items = checkChange(frozen, c.message).items;
  for (const e of c.expect) {
    asks++;
    const at = c.message.indexOf(e.phrase);
    const hit = at < 0 ? undefined : items.find((i) => i.span[0] < at + e.phrase.length && i.span[1] > at);
    if (hit) foundAsk++;
    if (hit?.kind === e.kind) kindOk++;
    else misses.push(`${c.id.padEnd(5)} change      "${e.phrase.slice(0, 40)}" gold ${e.kind} got ${hit?.kind ?? "(not found)"}`);
  }
}
say(`\nCHANGE CHECK  ${changes.length} messages, ${asks} asks: ${foundAsk}/${asks} found, ${kindOk}/${asks} given the right kind (${pct(kindOk, asks)})`);

say(`\nEVERY MISS (${misses.length})`);
for (const m of misses) say(`  ${m}`);
console.log(out.join("\n"));
