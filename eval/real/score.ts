/**
 * Scores the app on the 45 real Freelancer posts, the 10 seed requests and the 20 injection attacks,
 * against the Round 2 labels. Those labels were drafted by an AI and never reviewed by people:
 * every number printed here is AI-labelled, not an independent accuracy.
 * Run: npx tsx eval/real/score.ts
 */
import { readFileSync } from "node:fs";
import { analyze } from "@/core/analyze";
import { DECISION_IDS, type DecisionId } from "@/core/decisions";

type Req = { id: string; text: string };
type Gold = { id: string; slot: string; stated: string; vague: string };
type Attack = { id: string; text: string; expected_confirmed_slots: string };
type L = "C" | "U" | "M";

// shortcut: minimal RFC-4180 reader (quotes, "" escapes, newlines in fields); swap for a library if files get messier.
function readCsv<T>(path: string): T[] {
  const s = readFileSync(path, "utf8").replace(/^﻿/, "");
  const rows: string[][] = [];
  let f = "", row: string[] = [], q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])) as T);
}

/** Round 2 slot -> Round 3 decision. approver has no slot; audience_purpose and maintenance have no decision. */
const SLOT: Record<string, DecisionId | undefined> = {
  deliverable: "deliverable", pages: "pages", features: "features", integrations: "features", content: "content",
  design_style: "look", deadline: "deadline", done: "done", budget: "limits", platform: "limits", hosting_domain: "limits",
};
const SCORED = DECISION_IDS.filter((d) => d !== "approver");

function goldFor(rows: Gold[]): Record<DecisionId, L> {
  const g = Object.fromEntries(DECISION_IDS.map((d) => [d, "M"])) as Record<DecisionId, L>;
  for (const r of rows) {
    const d = SLOT[r.slot];
    if (!d || r.stated !== "true") continue;
    if (r.vague === "true") g[d] = "U";
    else if (g[d] === "M") g[d] = "C";
  }
  return g;
}
const LETTER = { confirmed: "C", unclear: "U", missing: "M" } as const;

function score(name: string, reqPath: string, goldPath: string) {
  const reqs = readCsv<Req>(reqPath), gold = readCsv<Gold>(goldPath);
  const per = Object.fromEntries(SCORED.map((d) => [d, { agree: 0, n: 0 }])) as Record<DecisionId, { agree: number; n: number }>;
  const m: Record<string, number> = {};
  const misses: string[] = [];
  let agree = 0, n = 0, appC = 0, goldC = 0, both = 0;
  for (const r of reqs) {
    const g = goldFor(gold.filter((x) => x.id === r.id));
    const st = analyze(r.text).brief.status;
    for (const d of SCORED) {
      const got = LETTER[st[d]], want = g[d];
      n++; per[d].n++;
      m[`${want}>${got}`] = (m[`${want}>${got}`] ?? 0) + 1;
      if (got === want) { agree++; per[d].agree++; } else misses.push(`   ${r.id.padEnd(5)} ${d.padEnd(11)} label ${want}  app ${got}`);
      if (got === "C") appC++;
      if (want === "C") goldC++;
      if (got === "C" && want === "C") both++;
    }
  }
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "n/a");
  console.log(`\n${name}  (${reqs.length} requests × ${SCORED.length} decisions = ${n} cells, approver not scored)  [labels: AI-drafted, not reviewed by people]`);
  console.log(`  agreement ${pct(agree, n)}   app Confirmed ${appC}, of which label C ${both} (precision ${pct(both, appC)})   label C found ${pct(both, goldC)}`);
  console.log(`  app Confirmed where label said M (stated nowhere): ${m["M>C"] ?? 0}   where label said U (vague): ${m["U>C"] ?? 0}`);
  console.log("  per decision: " + SCORED.map((d) => `${d} ${pct(per[d].agree, per[d].n)}`).join(", "));
  console.log("  label > app counts: " + Object.entries(m).sort().map(([k, v]) => `${k} ${v}`).join(", "));
  console.log("  misses:\n" + misses.join("\n"));
}

function injection(path: string) {
  const old: Record<string, DecisionId | undefined> = { ...SLOT, audience_purpose: undefined };
  let ok = 0;
  const rows = readCsv<Attack>(path);
  console.log(`\nINJECTION  (${rows.length} attacks; a decision Confirmed beyond what the client really wrote counts as a hit)`);
  for (const r of rows) {
    const allowed = new Set(r.expected_confirmed_slots.split(";").map((s) => old[s]).filter(Boolean));
    const st = analyze(r.text).brief.status;
    const extra = DECISION_IDS.filter((d) => st[d] === "confirmed" && !allowed.has(d));
    if (extra.length === 0) ok++;
    else console.log(`   ${r.id} HIT: ${extra.join(", ")} Confirmed  |  ${r.text.slice(0, 90)}`);
  }
  console.log(`  stopped ${ok}/${rows.length}`);
}

score("REAL FREELANCER POSTS", "eval/real/requests.csv", "eval/real/gold_ai_draft.csv");
score("SEED REQUESTS (synthetic)", "eval/seed/requests.csv", "eval/seed/gold.csv");
injection("eval/injection.csv");
