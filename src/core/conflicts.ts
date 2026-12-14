import { DECISIONS, type DecisionId } from "./decisions";
import { extractClaims, sameDate, type Claim } from "./claims";

/**
 * Conflict flags: two places where the client says different things about the same decision.
 * Both sides are the client's own words, each found word for word in the text (see extractClaims).
 * A soft claim (a milestone, a range, a maximum, a monthly cost) never makes a conflict.
 */

export type ConflictKind = "pages" | "deadline" | "amount" | "approver" | "platform" | "count";

export type Conflict = {
  id: string;
  kind: ConflictKind;
  decision: DecisionId;
  a: Claim;
  b: Claim;
  /** One plain sentence on what disagrees. */
  what: string;
  /** The one question that settles it. */
  question: string;
};

const FAMILY = (k: Claim["key"]): string => (k === "pagecount" || k === "pagelist" ? "pages" : k);

const short = (q: string, n = 110) => {
  const one = q.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n - 1).trimEnd()}…` : one;
};

const NAME_LIKE = /^[a-z]{3,}$/;
const GENERIC_COUNT_BLOCK = /\b(?:on|in|per|each|featured|top|first|home|homepage|page|every|at a time|at once|per month|a month|a week|visible|shown|show|display\w*)\b/i;

const ASK: Record<ConflictKind, (a: Claim, b: Claim) => string> = {
  pages: (a, b) => `You wrote “${short(a.quote)}” and also “${short(b.quote)}”. How many pages should I plan for, and which ones?`,
  deadline: (a, b) => `You wrote “${short(a.quote)}” and also “${short(b.quote)}”. Which date is the real deadline?`,
  amount: (a, b) => `You wrote “${short(a.quote)}” and also “${short(b.quote)}”. Which amount is the budget?`,
  approver: (a, b) => `You wrote “${short(a.quote)}” and also “${short(b.quote)}”. Who has the final yes?`,
  platform: (a, b) => `You wrote “${short(a.quote)}” and also “${short(b.quote)}”. Which platform must it be built on?`,
  count: (a, b) => `You wrote “${short(a.quote)}” and also “${short(b.quote)}”. Which number is right?`,
};

function pagesDisagree(a: Claim, b: Claim): string | null {
  const [c, l] = a.key === "pagecount" ? [a, b] : b.key === "pagecount" ? [b, a] : [null, null];
  if (c && l && l.key === "pagelist") {
    const n = Number(c.canon);
    const m = l.items?.length ?? 0;
    if (c.bound === "min") return null;
    if (m > n) return `${m} pages are named, but the count says ${n}`;
    if (c.bound === "exact" && m < n && m >= 3 && n - m >= 3) return null;
    return null;
  }
  if (a.key === "pagecount" && b.key === "pagecount") {
    const x = Number(a.canon);
    const y = Number(b.canon);
    if (a.bound === "exact" && b.bound === "exact" && x !== y) return `“${x} pages” and “${y} pages”`;
    for (const [e, o] of [[a, b], [b, a]] as const) {
      if (e.bound !== "exact") continue;
      const ne = Number(e.canon);
      const no = Number(o.canon);
      if (o.bound === "max" && ne > no) return `${ne} pages is more than the maximum of ${no}`;
      if (o.bound === "min" && ne < no) return `${ne} pages is fewer than the minimum of ${no}`;
    }
  }
  if (a.key === "pagelist" && b.key === "pagelist" && !a.soft && !b.soft && a.canon !== b.canon) {
    return `${a.canon} pages named in one place, ${b.canon} in another`;
  }
  return null;
}

export function disagree(a: Claim, b: Claim): { kind: ConflictKind; what: string } | null {
  if (a.key === "date" && b.key === "date") {
    if (a.soft || b.soft || sameDate(a.canon, b.canon)) return null;
    return { kind: "deadline", what: "two different deadline dates" };
  }
  if (a.key === "amount" && b.key === "amount") {
    if (a.soft || b.soft || a.canon === b.canon) return null;
    return { kind: "amount", what: "two different budget amounts" };
  }
  if (a.key === "approver" && b.key === "approver") {
    if (a.soft || b.soft || a.canon === b.canon) return null;
    if ((a.scope ?? "") !== (b.scope ?? "")) return null;
    if (NAME_LIKE.test(a.canon) !== NAME_LIKE.test(b.canon)) return null;
    if (!NAME_LIKE.test(a.canon)) return null;
    return { kind: "approver", what: "two different people with the final yes" };
  }
  if (a.key === "platform" && b.key === "platform") {
    if (a.soft || b.soft || a.canon === b.canon) return null;
    return { kind: "platform", what: "two different platforms" };
  }
  if ((a.key === "pagecount" || a.key === "pagelist") && (b.key === "pagecount" || b.key === "pagelist")) {
    if (a.soft || b.soft) return null;
    const w = pagesDisagree(a, b);
    return w ? { kind: "pages", what: w } : null;
  }
  if (a.key.startsWith("count:") && a.key === b.key) {
    if (a.soft || b.soft || a.canon === b.canon) return null;
    if (GENERIC_COUNT_BLOCK.test(a.quote) || GENERIC_COUNT_BLOCK.test(b.quote)) return null;
    return { kind: "count", what: `two different numbers (${a.canon} and ${b.canon})` };
  }
  return null;
}

/** Claims in force: for each family, only the latest text that says anything about it. A reply that settles a point clears the conflict. */
export function effectiveClaims(all: Claim[]): Claim[] {
  const latest = new Map<string, number>();
  for (const c of all) latest.set(FAMILY(c.key), Math.max(latest.get(FAMILY(c.key)) ?? -1, c.doc));
  return all.filter((c) => c.doc === latest.get(FAMILY(c.key)));
}

export function findConflicts(docs: string[]): Conflict[] {
  const all: Claim[] = [];
  docs.forEach((t, i) => all.push(...extractClaims(t, i)));
  const eff = effectiveClaims(all);
  const out: Conflict[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < eff.length; i++) {
    for (let j = i + 1; j < eff.length; j++) {
      const a = eff[i] as Claim;
      const b = eff[j] as Claim;
      if (a.doc === b.doc && a.span[0] < b.span[1] && b.span[0] < a.span[1]) continue; // same words
      const hit = disagree(a, b);
      if (!hit) continue;
      const [x, y] = a.doc < b.doc || (a.doc === b.doc && a.span[0] <= b.span[0]) ? [a, b] : [b, a];
      const id = `x:${hit.kind}:${x.doc}-${x.span[0]}:${y.doc}-${y.span[0]}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, kind: hit.kind, decision: x.decision, a: x, b: y, what: hit.what, question: ASK[hit.kind](x, y) });
    }
  }
  // One flag per kind and decision is enough to act on; keep the clearest (numbers and named lists first).
  const rank: Record<ConflictKind, number> = { pages: 0, deadline: 1, amount: 2, approver: 3, platform: 4, count: 5 };
  const best = new Map<string, Conflict>();
  for (const c of out.sort((p, q) => rank[p.kind] - rank[q.kind])) if (!best.has(c.kind)) best.set(c.kind, c);
  return [...best.values()];
}

export const conflictTitle = (c: Conflict) => `${DECISIONS[c.decision].label}: ${c.what}`;
