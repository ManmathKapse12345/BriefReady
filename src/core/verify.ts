import type { DecisionId } from "./decisions";
import { ASKED_BACK, G4_DECISIONS, TOOL_ORDER, cueMatches, findVague, gapFor, instructionAround, questionAround } from "./lexicon";
import type { Proposal } from "./schema";
import { locateQuote, numericTokens, stripQuoteWrap, type Span } from "./text";

export type GateId = "G1" | "G2" | "G3" | "G4";
/** ok: true passed, false failed, null not applicable or not reached. */
export type GateResult = { gate: GateId; ok: boolean | null; note: string };
export type Outcome = "confirmed" | "unclear" | "dropped";

export type Verdict = {
  id: string;
  proposal: Proposal;
  outcome: Outcome;
  gates: GateResult[];
  span: Span | null;
  /** The client's words, cut from the original request. Never the proposer's text. */
  quote: string;
  vague: string[];
  gap: string | null;
  reason: string;
  /** G3: the claimed value that was thrown away. */
  removedValue?: string;
  /** Which text the quote was cut from: 0 is the client request, 1 and up are client replies, in order. */
  doc?: number;
};

export const QUOTE_MAX = 160;

export const GATE_TITLE: Record<GateId, string> = {
  G1: "Quote exists in the request",
  G2: "Wording is concrete",
  G3: "Numbers and dates were written by the client",
  G4: "Quote is about this decision",
};

const human = (t: string) => t.slice(2);

function skipped(gate: GateId, note: string): GateResult {
  return { gate, ok: null, note };
}

function finish(gates: Record<GateId, GateResult>, rest: Omit<Verdict, "gates">): Verdict {
  return { ...rest, gates: [gates.G1, gates.G2, gates.G3, gates.G4] };
}

/** skip is only for the ablation table on the assurance page. The app never skips a gate. */
export type VerifyOptions = { skip?: readonly GateId[] };

export function verifyProposal(text: string, p: Proposal, id: string, opts: VerifyOptions = {}): Verdict {
  const off = (g: GateId) => opts.skip?.includes(g) ?? false;
  const g: Record<GateId, GateResult> = {
    G1: skipped("G1", "not run"),
    G2: skipped("G2", "not reached"),
    G3: skipped("G3", "not reached"),
    G4: skipped("G4", "not reached"),
  };
  const base = { id, proposal: p, vague: [] as string[], gap: null as string | null };

  // G1: the quote must be a contiguous, word-aligned piece of the request.
  const stripped = stripQuoteWrap(p.quote);
  if (stripped.length > QUOTE_MAX) {
    g.G1 = { gate: "G1", ok: false, note: `quote is longer than ${QUOTE_MAX} characters` };
    return finish(g, { ...base, outcome: "dropped", span: null, quote: p.quote, reason: "Quote too long to check." });
  }
  const found = locateQuote(text, p.quote, p.at);
  const span: Span | null = found ?? (off("G1") ? [0, 0] : null);
  if (!span) {
    g.G1 = { gate: "G1", ok: false, note: "these words are not in the request" };
    return finish(g, {
      ...base,
      outcome: "dropped",
      span: null,
      quote: p.quote,
      reason: "The claim has no matching words in the request, so it was dropped.",
    });
  }
  g.G1 = { gate: "G1", ok: true, note: "found word for word" };
  const quote = found ? text.slice(span[0], span[1]) : stripQuoteWrap(p.quote);

  // G4: a real quote must still be about the decision it is claimed for.
  if (G4_DECISIONS.has(p.decision) && !off("G4")) {
    const on = cueMatches(p.decision, quote);
    g.G4 = {
      gate: "G4",
      ok: on,
      note: on ? "the quote talks about this decision" : "the quote does not talk about this decision",
    };
    if (!on) {
      return finish(g, {
        ...base,
        outcome: "dropped",
        span,
        quote,
        reason: "The quote is real, but it is about something else, so the claim was dropped.",
      });
    }
  } else {
    g.G4 = skipped("G4", "open-ended decision, not checked");
  }

  // G3: numbers and dates in the claimed value must be in the quote.
  const inQuote = numericTokens(quote);
  const extra = [...numericTokens(p.value)].filter((t) => !inQuote.has(t));
  const g3ok = off("G3") || extra.length === 0;
  g.G3 = {
    gate: "G3",
    ok: g3ok,
    note: g3ok ? "no numbers or dates beyond the quote" : `“${extra.map(human).join("”, “")}” is not in the client's words`,
  };

  // G2: vague, hedged or incomplete wording can never be Confirmed.
  const vague = findVague(p.decision, quote);
  if (found && !vague.includes(TOOL_ORDER) && instructionAround(text, span[0], span[1])) vague.push(TOOL_ORDER);
  if (found && questionAround(text, span[1], p.decision)) vague.push(ASKED_BACK);
  const gap = gapFor(p.decision, quote);
  const g2ok = off("G2") || (vague.length === 0 && gap === null);
  g.G2 = {
    gate: "G2",
    ok: g2ok,
    note: g2ok
      ? "concrete wording"
      : [vague.length ? `vague wording: ${vague.join(", ")}` : "", gap ? gap : ""].filter(Boolean).join("; "),
  };

  const reasons: string[] = [];
  if (vague.length) reasons.push(`vague wording (${vague.join(", ")})`);
  if (gap) reasons.push(gap);
  if (!g3ok) reasons.push("the value claimed for it had numbers or dates the client never wrote, so the value was removed");
  const outcome: Outcome = g2ok && g3ok ? "confirmed" : "unclear";
  return finish(g, {
    ...base,
    vague,
    gap,
    outcome,
    span,
    quote,
    reason: outcome === "confirmed" ? "Concrete and in the client's words." : `Not confirmed: ${reasons.join("; ")}.`,
    ...(g3ok ? {} : { removedValue: p.value }),
  });
}

export function verifyAll(text: string, proposals: Proposal[], opts: VerifyOptions = {}): Verdict[] {
  return proposals.map((p, i) => verifyProposal(text, p, `${p.source}-${i}`, opts));
}

export const decisionOf = (v: Verdict): DecisionId => v.proposal.decision;
