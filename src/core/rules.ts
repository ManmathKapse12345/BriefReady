import { DECISION_IDS, type DecisionId } from "./decisions";
import { RULE_CUES, hasDeadlineSignal, hasRole } from "./lexicon";
import type { Proposal } from "./schema";
import { clauses, type Clause } from "./text";

const MAX_PER_DECISION = 3;
const WINDOW = 110;

/** Cuts a long clause down to a readable window around the match, on word edges. */
function tight(text: string, c: Clause, at: number, len: number): [number, number] {
  if (c.text.length <= WINDOW) return [c.start, c.end];
  const hit = c.start + at;
  let a = Math.max(c.start, hit - 50);
  let b = Math.min(c.end, hit + len + 60);
  if (a > c.start) {
    const sp = text.indexOf(" ", a);
    if (sp !== -1 && sp < hit) a = sp + 1;
  }
  if (b < c.end) {
    const sp = text.lastIndexOf(" ", b);
    if (sp > hit + len) b = sp;
  }
  return [a, b];
}

/** Start of an earlier clause in the same sentence that names who acts, or null. */
function reachBack(text: string, all: Clause[], ci: number): number | null {
  const cur = all[ci];
  if (!cur) return null;
  for (let k = 1; k <= 2; k++) {
    const prev = all[ci - k];
    const after = all[ci - k + 1];
    if (!prev || !after) return null;
    if (/[.!?\n]/.test(text.slice(prev.end, after.start))) return null;
    const joined = text.slice(prev.start, cur.end);
    if (hasRole(joined) && joined.length <= 140) return prev.start;
  }
  return null;
}

/**
 * RULES proposer: no model, no network. Picks clauses of the request that mention a decision.
 * It only PROPOSES. The same four gates in verify.ts judge it like any other source.
 */
export function proposeByRules(text: string): Proposal[] {
  const out: Proposal[] = [];
  const count: Partial<Record<DecisionId, number>> = {};
  const seen = new Set<string>();
  const all = clauses(text);
  for (const [ci, c] of all.entries()) {
    for (const id of DECISION_IDS) {
      if ((count[id] ?? 0) >= MAX_PER_DECISION) continue;
      const m = RULE_CUES[id].exec(c.text);
      if (!m) continue;
      let from = c.start;
      if (id === "approver" && !hasRole(c.text)) {
        // "The principal, Mr Rao, has to approve ..." is split at the commas. Reach back up to two clauses, inside the same sentence.
        const back = reachBack(text, all, ci);
        if (back === null) continue;
        from = back;
      }
      if (id === "deadline" && !hasDeadlineSignal(c.text)) continue;
      if (id === "deliverable" && c.text.trim().split(/\s+/).length < 3) continue;
      const [a, b] = from === c.start ? tight(text, c, m.index, m[0].length) : [from, c.end];
      const quote = text.slice(a, b);
      const key = `${id}|${a}|${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      count[id] = (count[id] ?? 0) + 1;
      out.push({ decision: id, value: quote, quote, source: "rules", at: a });
    }
  }
  return out;
}
