/**
 * Run this once with your own key to see the real model path work:
 *   LLM_BASE_URL=... LLM_API_KEY=... LLM_MODEL=... npm run smoke
 * It sends the bakery example, then shows what the model proposed and what the four checks did with it.
 * The request text and key are never logged anywhere else.
 */
import { analyze } from "../src/core/analyze";
import { SAMPLES } from "../src/core/samples";
import { maskPii, unmask } from "../src/core/mask";
import { readConfig } from "../src/server/config";
import { proposeWithLlm } from "../src/server/llm";

const cfg = readConfig();
if (!cfg) {
  console.error("Set LLM_BASE_URL, LLM_API_KEY and LLM_MODEL first (see .env.example).");
  process.exit(1);
}
const text = SAMPLES[0]!.text;
const m = maskPii(text);
const r = await proposeWithLlm(cfg, m.masked);
const proposals = r.proposals.map((p) => ({ ...p, quote: unmask(p.quote, m.table), value: unmask(p.value, m.table) }));
const a = analyze(text, proposals);
console.log(`model ${cfg.model}: ${proposals.length} proposals in ${r.ms} ms (${r.skipped} unreadable items skipped)`);
for (const v of a.verdicts.filter((x) => x.proposal.source === "llm")) {
  console.log(v.outcome.padEnd(9), v.proposal.decision.padEnd(11), JSON.stringify(v.proposal.quote), "|", v.gates.filter((g) => g.ok === false).map((g) => g.gate).join("+") || "ok");
}
