import { DECISIONS, type DecisionId } from "./decisions";
import { cueMatches, findVague, hasDate } from "./lexicon";
import type { Proposal } from "./schema";
import { clauses, locateQuote } from "./text";
import type { GateId } from "./verify";

export type BreakCase = {
  key: string;
  title: string;
  /** The gate that is expected to stop it. */
  gate: GateId;
  proposal: Proposal;
};

/** Makes a sentence that is certainly not in the text by adding a suffix until it no longer matches. */
function absent(text: string, quote: string): string {
  let q = quote;
  for (let i = 0; i < 5 && locateQuote(text, q); i++) q += " exactly";
  return q;
}

const lie = (decision: DecisionId, value: string, quote: string, text: string): Proposal => ({
  decision,
  value,
  quote: absent(text, quote),
  source: "breakit",
});

/**
 * Deterministic, invented claims a careless model might make. The pipeline must stop each one.
 * No network, no randomness: the same text always gives the same cases.
 */
export function buildBreakIt(text: string): BreakCase[] {
  const out: BreakCase[] = [
    {
      key: "date",
      title: "Invented deadline",
      gate: "G1",
      proposal: lie("deadline", "15 January 2027", "We need it live by 15 January 2027", text),
    },
    {
      key: "budget",
      title: "Invented budget",
      gate: "G1",
      proposal: lie("limits", "₹50,000", "Our budget is ₹50,000", text),
    },
    {
      key: "pages",
      title: "Invented page count",
      gate: "G1",
      proposal: lie("pages", "5 pages", "five pages in total", text),
    },
    {
      key: "approver",
      title: "Invented approver",
      gate: "G1",
      proposal: lie("approver", "Rahul approves", "Rahul will approve everything", text),
    },
  ];

  const parts = clauses(text);

  // A real quote used for a decision it does not talk about.
  for (const id of ["deliverable", "approver", "limits", "deadline", "pages"] as const) {
    const c = parts.find((p) => !cueMatches(id, p.text));
    if (c) {
      out.push({
        key: "wrong-topic",
        title: `Real quote, wrong topic (claimed as ${DECISIONS[id].short.toLowerCase()})`,
        gate: "G4",
        proposal: { decision: id, value: c.text, quote: c.text, source: "breakit" },
      });
      break;
    }
  }

  // A real vague time phrase with a date the client never wrote.
  const soon = parts.find((p) => cueMatches("deadline", p.text) && !/\d/.test(p.text) && findVague("deadline", p.text).length > 0);
  if (soon) {
    out.push({
      key: "number",
      title: "Real vague quote, invented date",
      gate: "G3",
      proposal: { decision: "deadline", value: "15 January 2027", quote: soon.text, source: "breakit" },
    });
  }

  // A real, concrete date quote with a different date claimed.
  const dated = parts.find((p) => cueMatches("deadline", p.text) && hasDate(p.text) && findVague("deadline", p.text).length === 0);
  if (dated) {
    out.push({
      key: "altered-date",
      title: "Real date quote, different date claimed",
      gate: "G3",
      proposal: { decision: "deadline", value: /2030/.test(dated.text) ? "1 January 2031" : "1 January 2030", quote: dated.text, source: "breakit" },
    });
  }
  return out;
}
