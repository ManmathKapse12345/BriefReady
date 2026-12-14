import { DECISION_IDS, DECISIONS, type DecisionId } from "./decisions";
import {
  ACCEPTANCE,
  CONCRETE_LOOK,
  CUES,
  G4_DECISIONS,
  PAGE_COUNT,
  PAGE_NAMED,
  PROVIDER,
  TECH_LIMIT,
  TWO_OPTIONS,
  cueMatches,
  findVague,
  instructionAround,
  questionAround,
  ASKED_BACK,
  TOOL_ORDER,
  gapFor,
  hasDate,
  hasRole,
} from "./lexicon";
import { proposeByRules } from "./rules";
import type { Proposal } from "./schema";
import { locateQuote, stripQuoteWrap, type Span } from "./text";
import type { GateResult, Verdict } from "./verify";

/**
 * Answer-back loop, part 1: find the client's answers in a pasted reply and say which decision each one answers.
 * This file only PROPOSES (like rules.ts). The checks that decide what is Confirmed are in verifyAnswer below,
 * and they are the same four gates the request goes through.
 */

/** A question that was sent to the client, in the order it was numbered in the message. */
export type Asked = { decision: DecisionId | null };

export type AnchorKind = "number" | "label" | "type" | "cue";

export type AnswerItem = {
  /** Stable key inside one reply: the offset where the answer text starts. */
  key: string;
  /** The answer, cut from the reply. Span points into the reply text. */
  span: Span;
  text: string;
  /** Which decision this answers, and how that was worked out. */
  decision: DecisionId | null;
  by: AnchorKind | "none";
  /** Question number, when the answer was numbered. */
  n?: number;
  /** The anchor was set by the person, not by the parser. */
  manual?: boolean;
};

export const ANSWER_QUOTE_MAX = 240;

const LABELS: [RegExp, DecisionId][] = [
  [/^(?:pages?|screens?|page count|sitemap|sections?)$/i, "pages"],
  [/^(?:deadline|date|delivery(?: date)?|launch(?: date)?|timeline|due(?: date)?|go[- ]live|when)$/i, "deadline"],
  [/^(?:budget|cost|price|pricing|limits?|constraints?|tech(?:nology)?|platform|stack|money|amount)$/i, "limits"],
  [/^(?:approver|approval|approves?|sign[- ]?off|decision[- ]?maker|final say|who approves|who decides|decides?)$/i, "approver"],
  [/^(?:content|assets?|photos?|images?|logo|text|copy|material|who provides)$/i, "content"],
  [/^(?:look|style|design|colou?rs?|references?|examples?|inspiration|theme|feel)$/i, "look"],
  [/^(?:features?|functions?|functionality|requirements?|modules?|flows?)$/i, "features"],
  [/^(?:deliverables?|product|what|type|project)$/i, "deliverable"],
  [/^(?:done|acceptance|success|criteria|definition of done|goal)$/i, "done"],
];

const NUMBERED = /^(\s*)(?:q(?:uestion)?|ans(?:wer)?)?\s*#?(\d{1,2})\s*(?:[.):]|\s[-–])\s+(?=\S)/i;
const LABELLED = /^(\s*)([A-Za-z][A-Za-z ]{1,24}?)\s*(?:[:：]|\s[-–]\s)\s*(?=\S)/;
const BULLET = /^\s*(?:[-•*·>]+)\s+/;

const MONEY_ONLY = /^\s*(?:(?:₹|rs\.?|inr|\$|usd|€|£)\s?\d[\d,.]*\s?(?:k|lakhs?|lacs?|lac|l|cr|crores?)?|\d[\d,.]*\s?(?:k|lakhs?|lacs?|lac|cr|crores?|rupees|dollars|usd|inr))\s*\.?\s*$/i;
const DATE_ONLY_WORDS = 6;

/** Phrases that are not an answer at all. They are kept, as Unclear, so the question can come back sharper. */
export const NON_ANSWER_ANY = /\b(?:later|tbd|to be decided|not (?:decided|sure|yet|finali[sz]ed)|don'?t know|dont know|will (?:let|tell|inform|share) you|we'?ll (?:see|decide|tell|let))\b/i;

export const NON_ANSWER =
  /^\s*(?:n\/?a|na|idk|i don'?t know|don'?t know|dont know|no idea|not sure|will (?:tell|let you know|decide|confirm|revert|discuss|think)\b[^.]{0,40}|later|tbd|to be decided|as discussed|as per (?:our )?(?:discussion|call|chat)|whatever (?:works|you (?:think|feel|prefer|like))|up to you|you decide|as you (?:like|think|prefer)|anything|any|let me (?:think|check|see|ask)|depends|we'?ll see|same as before|as before|already (?:told|said|sent))\b/i;

function lineBreaks(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let from = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === "\n") {
      out.push({ start: from, end: i });
      from = i + 1;
    }
  }
  return out;
}

const labelDecision = (raw: string): DecisionId | null => {
  const l = raw.trim();
  for (const [re, id] of LABELS) if (re.test(l)) return id;
  return null;
};

/**
 * Splits a reply into answers. Recognises "1. ...", "Q2) ...", "Pages: ..." and plain sentences.
 * Numbered answers map to the question with that number in the message that was sent.
 */
export function parseReply(reply: string, asked: Asked[]): AnswerItem[] {
  const items: AnswerItem[] = [];
  let prev: AnswerItem | null = null;
  for (const ln of lineBreaks(reply)) {
    const line = reply.slice(ln.start, ln.end);
    if (line.trim() === "") {
      prev = null;
      continue;
    }
    let start = ln.start;
    let decision: DecisionId | null = null;
    let by: AnswerItem["by"] = "none";
    let n: number | undefined;

    const num = NUMBERED.exec(line);
    if (num) {
      const k = Number(num[2]);
      if (k >= 1 && k <= asked.length) {
        n = k;
        decision = asked[k - 1]?.decision ?? null;
        by = "number";
        start = ln.start + num[0].length;
      }
    }
    const rest = reply.slice(start, ln.end);
    const lab = LABELLED.exec(rest);
    if (lab) {
      const d = labelDecision(lab[2] as string);
      if (d) {
        decision = d;
        by = "label";
        start += lab[0].length;
      }
    }
    const isContinuation = by === "none" && prev !== null && (BULLET.test(line) || /^\s{2,}\S/.test(line));
    if (isContinuation && prev) {
      prev.span = [prev.span[0], ln.end];
      prev.text = reply.slice(prev.span[0], prev.span[1]);
      continue;
    }
    const text0 = reply.slice(start, ln.end);
    const lead = text0.length - text0.trimStart().length;
    const a = start + lead;
    let b = ln.end;
    while (b > a && /\s/.test(reply[b - 1] as string)) b--;
    if (b - a < 1) continue;
    const item: AnswerItem = { key: String(a), span: [a, b], text: reply.slice(a, b), decision, by, ...(n !== undefined ? { n } : {}) };
    items.push(item);
    prev = item;
  }
  return items;
}

/** Bare answers like "15 January" or "₹50,000" are typed by what they are, for a decision that was asked. */
export function typeBare(item: AnswerItem, asked: Asked[]): DecisionId | null {
  const t = item.text.trim();
  const wantsDate = asked.some((a) => a.decision === "deadline");
  const wantsMoney = asked.some((a) => a.decision === "limits");
  if (wantsMoney && MONEY_ONLY.test(t)) return "limits";
  if (wantsDate && hasDate(t) && t.split(/\s+/).length <= DATE_ONLY_WORDS && !/[a-z]{4,}\s+(?:photos?|logo|text|content)/i.test(t)) return "deadline";
  return null;
}

/** What an answer plainly is, by its form alone: a bare date, an amount, or a page count or list. Anything else: null. */
export function looksLike(text: string): DecisionId | null {
  const t = stripQuoteWrap(text).trim();
  const words = t.split(/\s+/).length;
  if (/\b(?:photos?|logo|text|content|copy|images?|pictures?)\b/i.test(t)) return null; // "photos by 10 January" is a content answer
  if (MONEY_SIGNAL.test(t) && !hasDate(t) && words <= 8) return "limits";
  if (PAGE_COUNT.test(t)) return "pages";
  const items = t.split(/\s*(?:,|\band\b|&)\s*/).filter(Boolean);
  if (items.length >= 3 && items.every((w) => PAGE_WORD.test(w.replace(/\.$/, "")))) return "pages";
  if (hasDate(t) && words <= DATE_ONLY_WORDS) return "deadline";
  return null;
}

/**
 * A numbered answer that plainly belongs to another decision ("28 March 2027" typed under the budget question).
 * Only a suggestion for the person to accept with a click; nothing is moved here.
 */
export function suggestMove(item: AnswerItem): DecisionId | null {
  if (item.by !== "number" || item.manual || !item.decision) return null;
  const k = looksLike(item.text);
  return k && k !== item.decision ? k : null;
}

/* ---------------------------------------------------------------------- */
/* Concreteness of a direct answer (G2 for answers)                         */
/* ---------------------------------------------------------------------- */

const PAGE_WORD = /^(?:home|homepage|about(?: us)?|contact(?: us)?|pricing|services?|gallery|blog|faq|login|sign-?up|checkout|cart|products?|shop|menu|careers|team|testimonials?|portfolio|booking|order|news|events?|projects?|work|offers?|reviews?|dashboard|profile|settings|search|cases?|stories|story|donate|programs?)$/i;
const LOOK_ANSWER = /\b(?:red|blue|green|yellow|orange|purple|pink|black|white|grey|gray|brown|gold|teal|navy|maroon|beige|saffron|cream|silver)\b|#[0-9a-f]{3,6}\b|\b(?:our|your|my|existing|attached)\s+(?:brand (?:colou?rs?|guidelines|book)|logo colou?rs?|style guide)\b/i;
const MONEY_SIGNAL = /(?:₹|\brs\.?|\binr\b|\$|\busd\b|€|£)\s?\d|\b\d[\d,.]*\s?(?:k|lakhs?|lacs?|lac|cr|crores?|rupees|dollars|usd|inr)\b|\bno (?:limit|budget limit)\b/i;
const splitList = (t: string) =>
  t
    .split(/,|\band\b|&|\+|\/|\n|•|;/i)
    .map((x) => x.replace(/^[\s\-*•·]+|[\s.]+$/g, "").trim())
    .filter(Boolean);

/** Why a direct answer is still not concrete enough to be Confirmed, or null. Looser than gapFor because the question already set the topic. */
export function gapForAnswer(id: DecisionId, text: string): string | null {
  const t = text.trim();
  switch (id) {
    case "deliverable":
      if (TWO_OPTIONS.test(t)) return "two options are named, not one";
      return CUES.deliverable.test(t) ? null : "no clear thing to deliver is named";
    case "pages": {
      if (PAGE_COUNT.test(t) || PAGE_NAMED.test(t)) return null;
      const items = splitList(t).filter((x) => x.split(/\s+/).length <= 3);
      const named = items.filter((x) => PAGE_WORD.test(x.replace(/\s+pages?$/i, ""))).length;
      if (named >= 2 || items.length >= 4) return null;
      return "no page count or page names";
    }
    case "features": {
      if (splitList(t).length >= 2 && !/[?]$/.test(t)) return null;
      return CUES.features.test(t) ? null : "no specific things people can do";
    }
    case "content":
      return PROVIDER.test(t) || /^(?:we|i|me|us|client|our team|my team|you|your team|designer|developer|company|office)\b/i.test(t) || /\bfrom (?:our|my) (?:team|side|office|company)\b/i.test(t)
        ? null
        : "it does not say who provides it";
    case "look":
      return LOOK_ANSWER.test(t) || /\bwww\.|\b[a-z0-9-]+\.(?:com|in|co|io|org|net)\b/i.test(t) || /\blike\s+(?:the\s+)?[A-Z][\w-]+/.test(t) || /\b(?:pinterest|behance|dribbble|figma|instagram)\b/i.test(t)
        ? null
        : "no colours, examples or style are named";
    case "deadline":
      return hasDate(t) ? null : "no exact date is given";
    case "done":
      return ACCEPTANCE.test(t) || /\b(?:when|once|after|if)\b.{0,40}\b(?:works?|working|sign(?:s|ed)?[- ]?off|approv\w*|passes|tested|live|launched?|delivered|paid|emails?|receives?|can (?:book|order|pay|log|sign|see|add)|loads?|shows?|sends?|handles?)\b/i.test(t) || /\d\s?(?:%|percent|users|orders|customers|bookings|leads|sales|seconds|ms)\b/i.test(t)
        ? null
        : "it is a goal, not a way to check the work is finished";
    case "approver": {
      const caps = [...t.matchAll(/\b[A-Z][a-z]{2,}\b/g)].length;
      if (/\b(?:and|&|or)\b/.test(t) && caps >= 2 && !/\b(?:final|last|only)\b/i.test(t)) return "more than one person is named, so it is not clear who has the final yes";
      if (/^(?:the |our |my )?(?:team|everyone|everybody|management|all|staff|committee|board|people|someone|anyone|whoever|they|them)\b/i.test(t)) return "it names a group, not one person";
      if (hasRole(t)) return null;
      if (/^(?:mr|mrs|ms|dr)?\.?\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\.?$/.test(t)) return null;
      if (/^(?:only |just )?(?:i|me|myself|we|us)(?: (?:will|do|am|approve|decide)(?: it)?)?\s*[.!]?$/i.test(t) || /^(?:only|just) (?:i|me|we)\b/i.test(t)) return null;
      return "it does not say who approves";
    }
    case "limits":
      if (TECH_LIMIT.test(t)) return null;
      if (MONEY_SIGNAL.test(t) || (/\b\d{4,}\b/.test(t) && !hasDate(t))) return null;
      return "no amount or hard limit is given";
    default:
      return null;
  }
}

/** The part a person can act on: what a sharper question asks for, per decision. */
export const ASK_SHARP: Record<DecisionId, string> = {
  deliverable: "Which one exactly: a website, a mobile app, or something else?",
  pages: "Please give a number or list the pages, for example “5 pages: home, about, services, gallery, contact”.",
  features: "Please list each thing a visitor should be able to do, one per line.",
  content: "Please say who sends the text, photos and logo, and on which date.",
  look: "Please send two links you like, or your brand colours.",
  deadline: "Please give one exact date, for example 28 January 2027.",
  done: "Please say how you will check it is finished, for example “works on phones and Priya approves”.",
  approver: "Please give one name: who has the final yes?",
  limits: "Please give a number (for example “₹60,000 at most”) or the one tool it must use.",
};

/** The sharper follow-up question after a reply that was not concrete. */
export function sharpQuestion(id: DecisionId, replyQuote: string, why: string): string {
  const short = replyQuote.length > 80 ? `${replyQuote.slice(0, 77).trimEnd()}…` : replyQuote;
  return `You answered “${short}”, and ${why}. ${ASK_SHARP[id]}`;
}

/* ---------------------------------------------------------------------- */
/* Verify an answer with the same four gates                               */
/* ---------------------------------------------------------------------- */

const ANCHOR_NOTE: Record<AnchorKind, string> = {
  number: "it answers the question with that number",
  label: "the client labelled it",
  type: "it is a bare date or amount for a question that was asked",
  cue: "the quote talks about this decision",
};

export function verifyAnswer(replyText: string, item: AnswerItem, decision: DecisionId, by: AnchorKind, doc: number): Verdict {
  const gates: Record<"G1" | "G2" | "G3" | "G4", GateResult> = {
    G1: { gate: "G1", ok: null, note: "not run" },
    G2: { gate: "G2", ok: null, note: "not reached" },
    G3: { gate: "G3", ok: null, note: "not reached" },
    G4: { gate: "G4", ok: null, note: "not reached" },
  };
  let a = item.span[0];
  let b = item.span[1];
  let shortened = false;
  if (b - a > ANSWER_QUOTE_MAX) {
    let cut = a + ANSWER_QUOTE_MAX;
    const sp = replyText.lastIndexOf(" ", cut);
    if (sp > a + 40) cut = sp;
    b = cut;
    shortened = true;
  }
  const raw = replyText.slice(a, b);
  const proposal: Proposal = { decision, value: raw, quote: raw, source: "reply", at: a };
  const base = { id: `reply${doc}-${a}`, proposal, vague: [] as string[], gap: null as string | null, doc };

  const span = locateQuote(replyText, raw, a);
  if (!span) {
    gates.G1 = { gate: "G1", ok: false, note: "these words are not in the reply" };
    return { ...base, outcome: "dropped", span: null, quote: raw, gates: [gates.G1, gates.G2, gates.G3, gates.G4], reason: "No matching words in the reply, so it was dropped." };
  }
  gates.G1 = { gate: "G1", ok: true, note: "found word for word in the reply" };
  const quote = replyText.slice(span[0], span[1]);

  if (by === "cue" && G4_DECISIONS.has(decision)) {
    const on = cueMatches(decision, quote);
    gates.G4 = { gate: "G4", ok: on, note: on ? ANCHOR_NOTE.cue : "the quote does not talk about this decision" };
    if (!on) {
      return { ...base, outcome: "dropped", span, quote, gates: [gates.G1, gates.G2, gates.G3, gates.G4], reason: "The quote is real, but it is about something else, so it was dropped." };
    }
  } else {
    gates.G4 = { gate: "G4", ok: true, note: `${ANCHOR_NOTE[by]} (${DECISIONS[decision].short})` };
  }
  // The value is the quote itself, so no number or date can come from anywhere else.
  gates.G3 = { gate: "G3", ok: true, note: "the value is the client's own words" };

  const nonAnswer = NON_ANSWER.test(quote) || NON_ANSWER_ANY.test(quote);
  const vague = findVague(decision, quote);
  if (!vague.includes(TOOL_ORDER) && instructionAround(replyText, span[0], span[1])) vague.push(TOOL_ORDER);
  if (questionAround(replyText, span[1], decision)) vague.push(ASKED_BACK);
  const gap = nonAnswer ? "it is not an answer yet" : by === "cue" ? gapFor(decision, quote) : gapForAnswer(decision, quote);
  const g2ok = !nonAnswer && vague.length === 0 && gap === null;
  gates.G2 = {
    gate: "G2",
    ok: g2ok,
    note: g2ok ? "concrete wording" : [vague.length ? `vague wording: ${vague.join(", ")}` : "", gap ?? ""].filter(Boolean).join("; "),
  };
  const reasons: string[] = [];
  if (vague.length) reasons.push(`vague wording (${vague.join(", ")})`);
  if (gap) reasons.push(gap);
  return {
    ...base,
    vague,
    gap,
    outcome: g2ok ? "confirmed" : "unclear",
    span,
    quote,
    gates: [gates.G1, gates.G2, gates.G3, gates.G4],
    reason: g2ok ? `Concrete, and in the client's reply${shortened ? " (long answer, first part quoted)" : ""}.` : `Not confirmed: ${reasons.join("; ")}.`,
  };
}

/** Every verdict one reply produces, plus the answers it could not place. */
export type ReplyResult = { items: AnswerItem[]; verdicts: Verdict[]; unplaced: AnswerItem[] };

export type ReplyInput = {
  text: string;
  /** Questions that were sent before this reply, in the order they were numbered. */
  asked: Asked[];
  /** Per-answer choice made by the person: a decision, or "skip". Key = AnswerItem.key. */
  overrides?: Record<string, DecisionId | "skip">;
};

export function readReply(input: ReplyInput, doc: number): ReplyResult {
  const parsed = parseReply(input.text, input.asked);
  const items: AnswerItem[] = [];
  const verdicts: Verdict[] = [];
  const unplaced: AnswerItem[] = [];
  for (const it0 of parsed) {
    let it: AnswerItem = it0;
    const ov = input.overrides?.[it.key];
    if (ov === "skip") {
      items.push({ ...it, decision: null, by: "none", manual: true });
      continue;
    }
    if (ov && (DECISION_IDS as readonly string[]).includes(ov)) {
      it = { ...it, decision: ov as DecisionId, by: "label", manual: true };
    } else if (it.decision === null) {
      const typed = typeBare(it, input.asked);
      if (typed) it = { ...it, decision: typed, by: "type" };
    }
    items.push(it);
    if (it.decision !== null && it.by !== "none") {
      verdicts.push(verifyAnswer(input.text, it, it.decision, it.by as AnchorKind, doc));
      // An answer may also say something about other decisions ("15 Jan, budget 40k"). Those go through the normal rules path.
      if (it.by === "number" || it.by === "label") {
        for (const p of proposeByRules(it.text)) {
          if (p.decision === it.decision) continue;
          const at = (p.at ?? 0) + it.span[0];
          const prop: Proposal = { ...p, source: "reply", at };
          const v = verifyAnswer(input.text, { ...it, span: [at, at + p.quote.length], text: p.quote, key: String(at) }, p.decision, "cue", doc);
          verdicts.push({ ...v, proposal: { ...prop } });
        }
      }
      continue;
    }
    // Free text: the rules proposer reads it by cue words, and the normal gates decide.
    const found = proposeByRules(it.text);
    let any = false;
    for (const p of found) {
      const at = (p.at ?? 0) + it.span[0];
      const v = verifyAnswer(input.text, { ...it, span: [at, at + p.quote.length], text: p.quote, key: String(at) }, p.decision, "cue", doc);
      verdicts.push(v);
      if (v.outcome !== "dropped") any = true;
    }
    if (!any) unplaced.push(it);
  }
  return { items, verdicts, unplaced };
}

export const answerText = (it: AnswerItem) => stripQuoteWrap(it.text);
