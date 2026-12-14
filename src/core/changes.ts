import { extractClaims, type Claim } from "./claims";
import { disagree, effectiveClaims } from "./conflicts";
import { DECISIONS, type DecisionId } from "./decisions";
import { findVague } from "./lexicon";
import { clauses, locateQuote, type Span } from "./text";
import type { ThreadAnalysis } from "./thread";

/**
 * Change-request check. The brief has been agreed. The client sends a new message.
 * Each ask in it is marked: already covered, changes a Confirmed line (old and new side by side),
 * new and not in the brief, or too vague to judge. Nothing is judged that is not quoted from one of the two texts.
 */

export type ChangeKind = "covered" | "changes" | "new" | "vague";

export type ChangeItem = {
  id: string;
  kind: ChangeKind;
  /** The client's words in the new message. */
  quote: string;
  span: Span;
  decision?: DecisionId;
  /** What the brief said before, in the client's words from the agreed text. */
  agreed?: string;
  note: string;
};

export type Frozen = {
  docs: string[];
  lines: { decision: DecisionId; quote: string }[];
  at: string;
};

export type ChangeReport = {
  items: ChangeItem[];
  counts: Record<ChangeKind, number>;
  /** True when something changes a Confirmed line or is new. */
  scopeChanged: boolean;
  reply: string;
};

export function freezeAgreed(a: ThreadAnalysis, at = new Date().toISOString()): Frozen {
  return { docs: a.docs, lines: a.brief.lines.filter((l) => l.outcome === "confirmed").map((l) => ({ decision: l.decision, quote: l.quote })), at };
}

const STOP = new Set(
  "a an the and or of to for in on at by with we you i it is are be can could would should will please also add adding included include including another one more extra new need want like have has had make made get got this that these those our your my their them us me so just very really some any all as from about into also plus kindly".split(" "),
);

export const stem = (w: string) => {
  let x = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (x.length > 5 && x.endsWith("ing")) x = x.slice(0, -3);
  else if (x.length > 4 && x.endsWith("ies")) x = `${x.slice(0, -3)}y`;
  else if (x.length > 4 && /(?:ss|x|z|ch|sh)es$/.test(x)) x = x.slice(0, -2);
  else if (x.length > 3 && x.endsWith("s") && !x.endsWith("ss")) x = x.slice(0, -1);
  else if (x.length > 4 && x.endsWith("ed")) x = x.slice(0, -2);
  return x;
};

const stems = (s: string) => new Set(s.split(/[^A-Za-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w.toLowerCase())).map(stem).filter(Boolean));

const ADD_CUE = /\b(?:add|adding|also|another|one more|extra|include|including|additionally|plus|as well|in addition|we(?:'d| would)? (?:also )?(?:need|want|like)|can (?:we|you) (?:have|get|add|do)|need(?:s)? (?:a|an|to have)|want(?:s)? (?:a|an))\b/i;
const CHANGE_CUE = /\b(?:change|changed|changing|replace|instead|switch|swap|rather than|revise|update|modify|redo|rework|improve|better|tweak|polish|fix)\b/i;
const STYLE_VAGUE = /\b(?:modern|clean|fresh|pop|premium|professional|attractive|nicer|better|bigger|smaller|more (?:colou?rful|polished|professional|modern|visible)|catchy|impactful|beautiful|good[- ]looking|look(?:s)? (?:good|great|nice)|feel|vibe|wow|simple|faster|quicker|easier|friendlier|a bit|slightly|little)\b/i;

const clip = (s: string, n = 110) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

const agreedClaims = (docs: string[]) => {
  const all: Claim[] = [];
  docs.forEach((t, i) => all.push(...extractClaims(t, i)));
  return effectiveClaims(all);
};

const familyOf = (k: Claim["key"]) => (k === "pagecount" || k === "pagelist" ? "pages" : k);

export function checkChange(frozen: Frozen, message: string): ChangeReport {
  const items: ChangeItem[] = [];
  const agreedText = frozen.docs.join("\n");
  const agreedStems = stems(agreedText);
  const agreedClaimList = agreedClaims(frozen.docs);
  const used: Span[] = [];
  const overlapUsed = (a: number, b: number) => used.some(([x, y]) => a < y && x < b);
  const push = (it: Omit<ChangeItem, "id">) => {
    if (!locateQuote(message, it.quote, it.span[0])) return; // every quote must be the client's own words
    used.push(it.span);
    items.push({ ...it, id: `ch${items.length}` });
  };

  // 1. Facts that can be compared: dates, amounts, page counts, people, platforms, counts.
  const mine = extractClaims(message, 99);
  for (const c of mine) {
    if (overlapUsed(c.span[0], c.span[1])) continue;
    const peers = agreedClaimList.filter((a) => familyOf(a.key) === familyOf(c.key));
    const relax = (x: Claim): Claim => (x.boundOnly ? { ...x, soft: false } : x);
    const clash = peers.map((a) => ({ a, hit: disagree(relax(a), relax(c)) })).find((x) => x.hit);
    if (clash?.hit) {
      push({
        kind: "changes",
        quote: c.quote,
        span: c.span,
        decision: c.decision,
        agreed: clash.a.quote,
        note: `Changes what was agreed on ${DECISIONS[c.decision].short.toLowerCase()}: ${clash.hit.what}.`,
      });
      continue;
    }
    const same = peers.find((a) => a.canon === c.canon || (c.key === "date" && a.key === "date" && disagree({ ...a, soft: false }, { ...c, soft: false }) === null));
    if (same) {
      push({ kind: "covered", quote: c.quote, span: c.span, decision: c.decision, agreed: same.quote, note: "Already in the brief, nothing changes." });
    }
  }

  // 2. Everything else, clause by clause.
  for (const cl of clauses(message)) {
    if (overlapUsed(cl.start, cl.end)) continue;
    const text = cl.text.trim();
    if (text.length < 6) continue;
    const mineStems = [...stems(text)];
    if (!mineStems.length) continue;
    const add = ADD_CUE.test(text);
    const known = mineStems.filter((s) => agreedStems.has(s));
    const unknown = mineStems.filter((s) => !agreedStems.has(s));
    const vagueWords = findVague("features", text);
    const styleVague = STYLE_VAGUE.test(text) || vagueWords.length > 0;
    const change = CHANGE_CUE.test(text);

    if (add) {
      const nounish = unknown.filter((s) => s.length > 3);
      if (nounish.length === 0 && known.length > 0) {
        push({ kind: "covered", quote: cl.text, span: [cl.start, cl.end], note: "Everything named here is already in the brief." });
      } else if (nounish.length > 0 && !styleVague) {
        push({ kind: "new", quote: cl.text, span: [cl.start, cl.end], note: "Not in the agreed brief. Decide if it is in scope or a separate quote." });
      } else if (styleVague) {
        push({ kind: "vague", quote: cl.text, span: [cl.start, cl.end], note: "Too vague to judge. Ask what exactly should be added or changed." });
      }
      continue;
    }
    if ((change || styleVague) && /\b(?:make|want|need|should|can|could|please|let'?s|try|feel|look|looks?|change|update|improve|fix|tweak)\b/i.test(text) && unknown.length >= 1) {
      push({ kind: "vague", quote: cl.text, span: [cl.start, cl.end], note: "Too vague to judge. Ask what exactly should be different." });
      continue;
    }
    // Repeats the brief: most content words are already in it.
    if (mineStems.length >= 2 && known.length / mineStems.length >= 0.75 && !change) {
      push({ kind: "covered", quote: cl.text, span: [cl.start, cl.end], note: "Says what the brief already says." });
    }
  }

  items.sort((a, b) => a.span[0] - b.span[0]);
  const counts: Record<ChangeKind, number> = { covered: 0, changes: 0, new: 0, vague: 0 };
  for (const it of items) counts[it.kind]++;
  const reply = changeReply(items);
  return { items, counts, scopeChanged: counts.changes + counts.new > 0, reply };
}

export function changeReply(items: ChangeItem[]): string {
  const out: string[] = [];
  for (const it of items) {
    if (it.kind === "changes") out.push(`- Earlier we agreed “${clip(it.agreed ?? "")}”. Now you wrote “${clip(it.quote)}”. Should I treat this as a change to the plan (it may move the date or the price)?`);
    else if (it.kind === "new") out.push(`- “${clip(it.quote)}” is not in the plan we agreed. Do you want it added to this project, or quoted separately?`);
    else if (it.kind === "vague") out.push(`- “${clip(it.quote)}” could mean several things. What exactly should be different?`);
  }
  if (!out.length) return "Thanks, this matches what we agreed. No change to the plan.";
  return ["Hi, thanks for the update. Before I change anything, a quick check:", "", ...out, "", "A short reply to each is enough. Thanks!"].join("\n");
}
