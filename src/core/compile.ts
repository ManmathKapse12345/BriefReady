import { DECISION_IDS, DECISIONS, PRIORITY_LABEL, type DecisionId } from "./decisions";
import type { ProposalSource } from "./schema";
import type { Span } from "./text";
import type { GateResult, Verdict } from "./verify";

export type BriefLine = {
  id: string;
  decision: DecisionId;
  outcome: "confirmed" | "unclear";
  quote: string;
  span: Span;
  source: ProposalSource;
  vague: string[];
  reason: string;
  gates: GateResult[];
  /** 0 is the client request, 1 and up are client replies. The span points into that text. */
  doc: number;
  /** What this decision said before a later reply replaced it. */
  earlier?: { quote: string; doc: number; outcome: "confirmed" | "unclear" }[];
};

export type DecisionStatus = "confirmed" | "unclear" | "missing";

export type Question = {
  id: string;
  decision: DecisionId;
  kind: "unclear" | "missing";
  priority: 1 | 2 | 3;
  text: string;
  why: string;
  quotes: string[];
};

export type CheckItem = {
  id: string;
  decision: DecisionId;
  text: string;
  state: "ready" | "unclear" | "missing";
};

export type Brief = {
  lines: BriefLine[];
  status: Record<DecisionId, DecisionStatus>;
  missing: DecisionId[];
  questions: Question[];
  checklist: CheckItem[];
  counts: { confirmed: number; unclear: number; missing: number; questions: number };
};

const MAX_LINES_PER_DECISION = 4;
const MAX_QUESTIONS = 7;
const DELIVERABLE_DECISIONS: DecisionId[] = ["deliverable", "pages", "features", "content"];

const overlaps = (a: Span, b: Span) => a[0] < b[1] && b[0] < a[1];
const docOf = (v: { doc?: number }) => v.doc ?? 0;

/** Keeps verdicts that survived the gates, removes overlaps (the more cautious line wins). */
export function selectLines(verdicts: Verdict[]): BriefLine[] {
  const kept: BriefLine[] = [];
  for (const v of verdicts) {
    if (v.outcome === "dropped" || !v.span) continue;
    const line: BriefLine = {
      id: `l:${v.proposal.decision}:${docOf(v) > 0 ? `r${docOf(v)}:` : ""}${v.span[0]}-${v.span[1]}`,
      decision: v.proposal.decision,
      outcome: v.outcome,
      quote: v.quote,
      span: v.span,
      source: v.proposal.source,
      vague: v.vague,
      reason: v.reason,
      gates: v.gates,
      doc: docOf(v),
    };
    // G3 alone demoted it: the quote is fine, only the proposer's claimed value was invented.
    // That says nothing against another proposer's reading of the same words, so it never overrides one.
    const claimOnly = v.removedValue !== undefined && v.vague.length === 0 && v.gap === null;
    const clash = kept.findIndex((k) => k.decision === line.decision && k.doc === line.doc && overlaps(k.span, line.span));
    if (clash === -1) {
      kept.push(line);
    } else if (!claimOnly && kept[clash]?.outcome === "confirmed" && line.outcome === "unclear") {
      kept[clash] = line;
    }
  }
  const perDecision: Partial<Record<DecisionId, number>> = {};
  return kept
    .sort((a, b) => a.doc - b.doc || a.span[0] - b.span[0])
    .filter((l) => {
      const n = (perDecision[l.decision] ?? 0) + 1;
      perDecision[l.decision] = n;
      return n <= MAX_LINES_PER_DECISION;
    });
}

export function compile(verdicts: Verdict[]): Brief {
  const lines = selectLines(verdicts);
  const status = {} as Record<DecisionId, DecisionStatus>;
  for (const id of DECISION_IDS) {
    const mine = lines.filter((l) => l.decision === id);
    status[id] = mine.some((l) => l.outcome === "unclear") ? "unclear" : mine.length ? "confirmed" : "missing";
  }
  const missing = DECISION_IDS.filter((id) => status[id] === "missing");

  const all: Question[] = [];
  for (const id of DECISION_IDS) {
    const meta = DECISIONS[id];
    if (status[id] === "unclear") {
      const quotes = lines.filter((l) => l.decision === id && l.outcome === "unclear").map((l) => l.quote);
      all.push({
        id: `q-${id}`,
        decision: id,
        kind: "unclear",
        priority: meta.priority,
        text: meta.askVague.replace("{q}", quotes[0] ?? ""),
        why: meta.why,
        quotes,
      });
    } else if (status[id] === "missing") {
      all.push({ id: `q-${id}`, decision: id, kind: "missing", priority: meta.priority, text: meta.ask, why: meta.why, quotes: [] });
    }
  }
  const order = (q: Question) => q.priority * 10 + (q.kind === "unclear" ? 0 : 1);
  const questions = all.sort((a, b) => order(a) - order(b)).slice(0, MAX_QUESTIONS);

  const checklist: CheckItem[] = [];
  for (const id of DELIVERABLE_DECISIONS) {
    const mine = lines.filter((l) => l.decision === id);
    if (mine.length === 0) {
      checklist.push({ id: `c-${id}`, decision: id, text: `${DECISIONS[id].label}: not stated yet`, state: "missing" });
      continue;
    }
    for (const l of mine) {
      checklist.push({
        id: `c-${l.id}`,
        decision: id,
        text: `${DECISIONS[id].short}: “${l.quote}”`,
        state: l.outcome === "confirmed" ? "ready" : "unclear",
      });
    }
  }

  const confirmed = lines.filter((l) => l.outcome === "confirmed").length;
  return {
    lines,
    status,
    missing,
    questions,
    checklist,
    counts: { confirmed, unclear: lines.length - confirmed, missing: missing.length, questions: questions.length },
  };
}

/* ------------------------------------------------------------------ */
/* Editable document: what the user edits, tags and copies             */
/* ------------------------------------------------------------------ */

export type DocLine = {
  id: string;
  /** Not editable: the decision label. */
  label: string;
  /** Editable text. */
  text: string;
  /** The text the app produced, to tell edited lines from untouched ones. */
  original: string;
  added: boolean;
  /** Client's words behind this line (for highlight). */
  span?: Span;
  decision?: DecisionId;
  state?: "ready" | "unclear" | "missing";
  priority?: 1 | 2 | 3;
  /** How the line was checked (brief lines only). */
  gates?: GateResult[];
  reason?: string;
  source?: ProposalSource;
  /** 0 = client request, 1 and up = client reply. */
  doc?: number;
  /** What this said before a later reply replaced it. */
  earlier?: { quote: string; doc: number }[];
};

export type Doc = {
  confirmed: DocLine[];
  unclear: DocLine[];
  missing: DocLine[];
  checklist: DocLine[];
  questions: DocLine[];
};

export function toDoc(brief: Brief): Doc {
  const mk = (id: string, label: string, text: string, extra: Partial<DocLine> = {}): DocLine => ({
    id,
    label,
    text,
    original: text,
    added: false,
    ...extra,
  });
  return {
    confirmed: brief.lines
      .filter((l) => l.outcome === "confirmed")
      .map((l) => mk(l.id, DECISIONS[l.decision].label, `“${l.quote}”`, { span: l.span, decision: l.decision, gates: l.gates, reason: l.reason, source: l.source, doc: l.doc, earlier: l.earlier })),
    unclear: brief.lines
      .filter((l) => l.outcome === "unclear")
      .map((l) => mk(l.id, DECISIONS[l.decision].label, `“${l.quote}”`, { span: l.span, decision: l.decision, gates: l.gates, reason: l.reason, source: l.source, doc: l.doc, earlier: l.earlier })),
    missing: brief.missing.map((id) =>
      mk(`m-${id}`, DECISIONS[id].label, "Not in the request. To be confirmed with the client.", { decision: id }),
    ),
    checklist: brief.checklist.map((c) => mk(c.id, DECISIONS[c.decision].short, c.text, { decision: c.decision, state: c.state })),
    questions: brief.questions.map((q) =>
      mk(q.id, PRIORITY_LABEL[q.priority], q.text, { decision: q.decision, priority: q.priority }),
    ),
  };
}

export const isEdited = (l: DocLine) => !l.added && l.text !== l.original;
const tag = (l: DocLine) => `${l.doc ? ` (client reply ${l.doc})` : ""}${l.added ? " (added by you)" : isEdited(l) ? " (edited by you)" : ""}`;

const bullets = (ls: DocLine[], empty: string, fmt: (l: DocLine) => string) =>
  ls.length ? ls.map(fmt).join("\n") : empty;

/** Conflicts are passed as plain sentences so this file does not depend on the conflict finder. */
export function docToMarkdown(doc: Doc, original: string, replies: string[] = [], conflicts: { what: string; question: string }[] = []): string {
  const quoted = original
    .trim()
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");
  return [
    "# Draft brief",
    "Drafted from the client's request. Lines in quotation marks are the client's own words. Nothing here has been sent to anyone.",
    "",
    "## Confirmed (in the client's words)",
    bullets(doc.confirmed, "- Nothing in the request is concrete enough to confirm yet.", (l) => `- **${l.label}:** ${l.text}${tag(l)}`),
    "",
    "## Unclear (needs a clearer answer)",
    bullets(doc.unclear, "- Nothing unclear.", (l) => `- **${l.label}:** ${l.text}${tag(l)}`),
    "",
    "## Missing (not in the request)",
    bullets(doc.missing, "- Nothing missing.", (l) => `- **${l.label}:** ${l.text}${tag(l)}`),
    "",
    ...(conflicts.length ? ["## Contradictions (the client said two different things)", ...conflicts.map((c) => `- ${c.what} Ask: ${c.question}`), ""] : []),
    "## Deliverables checklist",
    bullets(doc.checklist, "- Nothing listed.", (l) => `- [ ] ${l.text}${l.state === "ready" ? "" : l.state === "unclear" ? " (needs clarifying)" : ""}${tag(l)}`),
    "",
    "## Questions for the client",
    bullets(doc.questions, "No open questions.", (l) => `${doc.questions.indexOf(l) + 1}. [${l.label}] ${l.text}${tag(l)}`),
    "",
    "## Original request",
    quoted,
    "",
    ...replies.flatMap((r, i) => [`## Client reply ${i + 1}`, ...r.trim().split("\n").map((l) => `> ${l}`), ""]),
  ].join("\n");
}

export function clientMessage(doc: Doc): string {
  const qs = doc.questions;
  if (!qs.length) return "Hi, thanks for the request. I have what I need to start. I will confirm the plan shortly.";
  return [
    "Hi, thanks for the details. Before I put a plan and price together, could you help me with these?",
    "",
    ...qs.map((q, i) => `${i + 1}. ${q.text}`),
    "",
    "A short reply to each is enough. Thanks!",
  ].join("\n");
}

export function checklistText(doc: Doc): string {
  return doc.checklist.map((l) => `[ ] ${l.text}`).join("\n");
}
