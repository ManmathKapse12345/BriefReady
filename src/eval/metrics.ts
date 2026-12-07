import { analyze } from "@/core/analyze";
import { buildBreakIt } from "@/core/breakit";
import { DECISION_IDS, type DecisionId } from "@/core/decisions";
import type { GateId } from "@/core/verify";
import { LABEL_STATUS, goldFor, type GoldItem } from "./golden";

export type Config = { name: string; skip: GateId[]; keywordOnly?: boolean };

export const CONFIGS: Config[] = [
  { name: "All four checks (the app)", skip: [] },
  { name: "Without G1 (quote exists)", skip: ["G1"] },
  { name: "Without G2 (concrete wording)", skip: ["G2"] },
  { name: "Without G3 (numbers and dates)", skip: ["G3"] },
  { name: "Without G4 (about this decision)", skip: ["G4"] },
  { name: "No checks (keyword match only)", skip: ["G1", "G2", "G3", "G4"], keywordOnly: true },
];

export type Miss = { id: string; decision: DecisionId; gold: string; got: string };

export type Score = {
  config: string;
  texts: number;
  cells: number;
  agree: number;
  /** predicted Confirmed that the gold label does not call Confirmed. The costly mistake. */
  falseConfirmed: number;
  predictedConfirmed: number;
  goldConfirmed: number;
  confirmedHit: number;
  /** Confirmed lines whose quote is not word for word in the request. */
  unsupportedLines: number;
  /** Invented claims from a simulated careless model that ended up Confirmed. */
  inventedConfirmed: number;
  inventedTotal: number;
  misses: Miss[];
};

export function score(items: GoldItem[], cfg: Config): Score {
  const s: Score = {
    config: cfg.name,
    texts: items.length,
    cells: 0,
    agree: 0,
    falseConfirmed: 0,
    predictedConfirmed: 0,
    goldConfirmed: 0,
    confirmedHit: 0,
    unsupportedLines: 0,
    inventedConfirmed: 0,
    inventedTotal: 0,
    misses: [],
  };
  for (const it of items) {
    const gold = goldFor(it.gold);
    const cases = buildBreakIt(it.text);
    const a = analyze(it.text, cases.map((c) => c.proposal), { skip: cfg.skip });
    const status = { ...a.brief.status };

    // Brief built from the rules alone is what is compared with the labels.
    const rulesOnly = analyze(it.text, [], { skip: cfg.skip });
    for (const id of DECISION_IDS) {
      const got = cfg.keywordOnly ? (rulesOnly.brief.lines.some((l) => l.decision === id) ? "confirmed" : "missing") : rulesOnly.brief.status[id];
      const want = LABEL_STATUS[gold[id]];
      s.cells++;
      if (got === want) s.agree++;
      else s.misses.push({ id: it.id, decision: id, gold: want, got });
      if (got === "confirmed") {
        s.predictedConfirmed++;
        if (want === "confirmed") s.confirmedHit++;
        else s.falseConfirmed++;
      }
      if (want === "confirmed") s.goldConfirmed++;
    }
    const norm = (x: string) => x.replace(/\s+/g, " ").toLowerCase();
    const hay = norm(it.text);
    for (const l of a.brief.lines) if (l.outcome === "confirmed" && !hay.includes(norm(l.quote))) s.unsupportedLines++;

    const extraIds = new Set(cases.map((c) => c.proposal));
    for (const v of a.verdicts) {
      if (!extraIds.has(v.proposal)) continue;
      s.inventedTotal++;
      const confirmedOnBrief = a.brief.lines.some((l) => l.outcome === "confirmed" && l.id === `l:${v.proposal.decision}:${v.span?.[0]}-${v.span?.[1]}` && l.source === "breakit");
      if (v.outcome === "confirmed" && (confirmedOnBrief || cfg.skip.length > 0)) s.inventedConfirmed++;
    }
    void status;
  }
  return s;
}

export type NullResult = { texts: number; linesFound: number; allMissing: number };

export function nullTest(noise: string[]): NullResult {
  let linesFound = 0;
  let allMissing = 0;
  for (const t of noise) {
    const b = analyze(t).brief;
    linesFound += b.lines.length;
    if (b.missing.length === DECISION_IDS.length) allMissing++;
  }
  return { texts: noise.length, linesFound, allMissing };
}

export const pct = (n: number, d: number) => (d === 0 ? "n/a" : `${((100 * n) / d).toFixed(0)}%`);
