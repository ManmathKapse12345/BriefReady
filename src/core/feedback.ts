/**
 * The tester's result block: plain text the tester copies and sends by hand. Nothing here touches the network.
 * One block per request. It carries ratings only, unless the tester opts in to include the text.
 */
import { DECISION_IDS, type DecisionId } from "./decisions";
import { maskPii } from "./mask";

export const FEEDBACK_HEAD = "BRIEFREADY TEST v1";
const END = "END";

export type LineRating = { decision: DecisionId; outcome: "confirmed" | "unclear"; rating: "right" | "wrong" | "unrated"; note: string; quote?: string };
export type MissingRating = { decision: DecisionId; missed: boolean; note: string };
export type QuestionRating = { decision: DecisionId; rating: "useful" | "not-useful" | "unrated" };
export type Feedback = { lines: LineRating[]; missing: MissingRating[]; questions: QuestionRating[]; note: string; text?: string };

// One field per line: a note may not break the format, so line breaks and the separator become spaces.
const clean = (s: string) => s.replace(/[\r\n|]+/g, " ").replace(/\s+/g, " ").trim();
const isDecision = (s: string | undefined): s is DecisionId => (DECISION_IDS as readonly string[]).includes(s ?? "");

/** Builds the block. Quotes and the request text are included only with consent, and are masked first. */
export function formatFeedback(f: Feedback, includeText: boolean): string {
  const out = [FEEDBACK_HEAD];
  for (const l of f.lines) {
    out.push(["line", l.decision, l.outcome, l.rating, clean(l.note)].join("|"));
    if (includeText && l.quote) out.push(["quote", l.decision, clean(maskPii(l.quote).masked)].join("|"));
  }
  for (const m of f.missing) out.push(["missing", m.decision, m.missed ? "missed" : "ok", clean(m.note)].join("|"));
  for (const q of f.questions) out.push(["question", q.decision, q.rating].join("|"));
  if (f.note.trim()) out.push(["note", clean(f.note)].join("|"));
  if (includeText && f.text) out.push(["text", maskPii(f.text).masked.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/\|/g, "/")].join("|"));
  out.push(END);
  return out.join("\n");
}

export type ParseResult = { blocks: Feedback[]; examples: number; rejected: { reason: string; at: number }[] };

/**
 * Reads every block in a pasted file. A block whose head says EXAMPLE is counted and skipped.
 * A block with another version, an unknown row or a bad value is rejected whole, never half-read.
 */
export function parseFeedback(raw: string): ParseResult {
  const rows = raw.replace(/^﻿/, "").split(/\r?\n/).map((r) => r.trim());
  const res: ParseResult = { blocks: [], examples: 0, rejected: [] };
  for (let i = 0; i < rows.length; i++) {
    const head = rows[i]!;
    if (!/^BRIEFREADY TEST\b/.test(head)) continue;
    const start = i + 1;
    const body: string[] = [];
    let j = i + 1;
    for (; j < rows.length && rows[j] !== END && !/^BRIEFREADY TEST\b/.test(rows[j]!); j++) if (rows[j]) body.push(rows[j]!);
    const closed = rows[j] === END;
    i = closed ? j : j - 1;
    if (/\bEXAMPLE\b/.test(head)) {
      res.examples++;
      continue;
    }
    if (head !== FEEDBACK_HEAD) {
      res.rejected.push({ reason: `unknown version "${head}"`, at: start });
      continue;
    }
    if (!closed) {
      res.rejected.push({ reason: "no END line", at: start });
      continue;
    }
    const b = readBody(body);
    if (typeof b === "string") res.rejected.push({ reason: b, at: start });
    else res.blocks.push(b);
  }
  return res;
}

function readBody(body: string[]): Feedback | string {
  const f: Feedback = { lines: [], missing: [], questions: [], note: "" };
  for (const row of body) {
    const [kind, ...p] = row.split("|");
    if (kind === "line") {
      const [d, outcome, rating, ...note] = p;
      if (!isDecision(d) || (outcome !== "confirmed" && outcome !== "unclear") || (rating !== "right" && rating !== "wrong" && rating !== "unrated")) return `bad line row: ${row}`;
      f.lines.push({ decision: d, outcome, rating, note: note.join(" ").trim() });
    } else if (kind === "quote") {
      const [d, ...q] = p;
      const last = f.lines[f.lines.length - 1];
      if (!isDecision(d) || !last || last.decision !== d) return `quote without its line: ${row}`;
      last.quote = q.join(" ");
    } else if (kind === "missing") {
      const [d, v, ...note] = p;
      if (!isDecision(d) || (v !== "missed" && v !== "ok")) return `bad missing row: ${row}`;
      f.missing.push({ decision: d, missed: v === "missed", note: note.join(" ").trim() });
    } else if (kind === "question") {
      const [d, v] = p;
      if (!isDecision(d) || (v !== "useful" && v !== "not-useful" && v !== "unrated")) return `bad question row: ${row}`;
      f.questions.push({ decision: d, rating: v });
    } else if (kind === "note") f.note = p.join(" ").trim();
    else if (kind === "text") f.text = p.join("|").replace(/\\(\\|n)/g, (_, c: string) => (c === "n" ? "\n" : "\\"));
    else return `unknown row: ${row}`;
  }
  return f;
}
