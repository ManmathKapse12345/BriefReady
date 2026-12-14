import { readReply, sharpQuestion, type ReplyResult } from "./answers";
import { compile, type Brief, type Question } from "./compile";
import { findConflicts, type Conflict } from "./conflicts";
import { DECISIONS, DECISION_IDS, type DecisionId } from "./decisions";
import { proposeByRules } from "./rules";
import type { Proposal } from "./schema";
import { verifyAll, type VerifyOptions, type Verdict } from "./verify";

/**
 * A thread is the client's request plus every reply pasted back. One engine reads all of it:
 * - each reply answer is checked by the same four gates as the request (answers.ts),
 * - a concrete answer replaces an Unclear or Missing decision, a vague one keeps it Unclear and the question comes back sharper,
 * - something already Confirmed is never silently replaced: a contradiction is flagged (conflicts.ts).
 */

export type Reply = {
  text: string;
  /** The decisions asked about, in the order they were numbered in the message that was sent. */
  asked: (DecisionId | null)[];
  /** Person's own mapping: answer key -> decision or "skip". */
  overrides?: Record<string, DecisionId | "skip">;
};

export type Thread = { request: string; replies: Reply[] };

export type ThreadAnalysis = {
  docs: string[];
  verdicts: Verdict[];
  brief: Brief;
  replies: ReplyResult[];
  conflicts: Conflict[];
};

const ADDITIVE: ReadonlySet<DecisionId> = new Set(["features", "content", "look"]);

const sameQuote = (a: Verdict, b: Verdict) => a.quote.trim().toLowerCase() === b.quote.trim().toLowerCase();
const live = (v: Verdict) => v.outcome !== "dropped" && v.span !== null;
const docOf = (v: Verdict) => v.doc ?? 0;

export function analyzeThread(thread: Thread, extras: Proposal[] = [], opts: VerifyOptions = {}): ThreadAnalysis {
  const docs = [thread.request, ...thread.replies.map((r) => r.text)];
  const requestVerdicts = verifyAll(thread.request, [...proposeByRules(thread.request), ...extras], opts);

  const cur = new Map<DecisionId, Verdict[]>();
  const earlier = new Map<DecisionId, Verdict[]>();
  for (const v of requestVerdicts) {
    if (!live(v)) continue;
    cur.set(v.proposal.decision, [...(cur.get(v.proposal.decision) ?? []), { ...v, doc: 0 }]);
  }

  const results: ReplyResult[] = [];
  thread.replies.forEach((r, i) => {
    const doc = i + 1;
    const res = readReply({ text: r.text, asked: r.asked.map((decision) => ({ decision })), overrides: r.overrides }, doc);
    results.push(res);
    const byDecision = new Map<DecisionId, Verdict[]>();
    for (const v of res.verdicts) if (live(v)) byDecision.set(v.proposal.decision, [...(byDecision.get(v.proposal.decision) ?? []), v]);
    for (const [d, group] of byDecision) {
      const existing = cur.get(d) ?? [];
      const confirmedNow = group.filter((v) => v.outcome === "confirmed");
      const unclearNow = group.filter((v) => v.outcome === "unclear");
      const allConfirmedBefore = existing.length > 0 && existing.every((v) => v.outcome === "confirmed");
      if (allConfirmedBefore) {
        // A confirmed line is never silently replaced. New concrete words are added; contradictions are flagged below.
        const fresh = confirmedNow.filter((n) => !existing.some((e) => sameQuote(e, n)));
        if (fresh.length) cur.set(d, [...existing, ...fresh]);
        continue;
      }
      if (confirmedNow.length) {
        const keep = ADDITIVE.has(d) ? existing.filter((v) => v.outcome === "confirmed") : [];
        const drop = existing.filter((v) => !keep.includes(v));
        if (drop.length) earlier.set(d, [...(earlier.get(d) ?? []), ...drop]);
        cur.set(d, [...keep, ...confirmedNow]);
      } else if (unclearNow.length) {
        if (existing.length) earlier.set(d, [...(earlier.get(d) ?? []), ...existing]);
        cur.set(d, unclearNow);
      }
    }
  });

  let kept = [...cur.values()].flat();

  // Conflict flags. A confirmed line that sits inside a contradiction is not Confirmed.
  // A concrete reply answer about the same decision, written after both sides, settles the point.
  const conflicts = findConflicts(docs).filter(
    (c) => !kept.some((v) => v.proposal.decision === c.decision && v.outcome === "confirmed" && docOf(v) > Math.max(c.a.doc, c.b.doc)),
  );
  if (conflicts.length) {
    const hit = (v: Verdict, c: Conflict) =>
      [c.a, c.b].some((cl) => cl.doc === docOf(v) && v.span && cl.span[0] < v.span[1] && v.span[0] < cl.span[1]);
    kept = kept.map((v) => {
      if (v.outcome !== "confirmed") return v;
      for (const c of conflicts) {
        if (c.decision !== v.proposal.decision) continue;
        const inDocs = docOf(v) === c.a.doc || docOf(v) === c.b.doc;
        if (inDocs && (hit(v, c) || !kept.some((o) => o !== v && o.proposal.decision === c.decision && hit(o, c)))) {
          return { ...v, outcome: "unclear" as const, gap: `contradicts itself: ${c.what}`, reason: `Not confirmed: the client says two different things (${c.what}).` };
        }
      }
      return v;
    });
  }

  const base = compile(kept);

  // History: what a decision said before a reply replaced it.
  const lines = base.lines.map((l, idx, arr) => {
    const old = earlier.get(l.decision);
    const first = arr.findIndex((x) => x.decision === l.decision) === idx;
    if (!old?.length || !first) return l;
    return { ...l, earlier: old.map((v) => ({ quote: v.quote, doc: docOf(v), outcome: v.outcome as "confirmed" | "unclear" })) };
  });

  // Questions: a vague reply makes the question sharper, a conflict becomes its own question.
  let questions: Question[] = base.questions.map((q) => {
    const reply = lines.find((l) => l.decision === q.decision && l.outcome === "unclear" && l.doc > 0 && l.source === "reply");
    if (!reply) return q;
    const gapText = reply.reason.replace(/^Not confirmed: /, "").split(";").map((x) => x.trim().replace(/\.$/, "")).find((x) => x && !x.startsWith("vague wording"));
    const why = reply.vague.length ? `“${reply.vague[0]}” is not something I can plan from` : (gapText ?? "it is not an answer yet");
    return { ...q, text: sharpQuestion(q.decision, reply.quote, why), quotes: [reply.quote] };
  });
  for (const c of conflicts) {
    const id = `q-x-${c.kind}`;
    questions = questions.filter((q) => !(q.decision === c.decision && q.kind === "unclear" && q.quotes.length <= 1 && q.id === `q-${c.decision}`));
    questions.push({ id, decision: c.decision, kind: "unclear", priority: DECISIONS[c.decision].priority, text: c.question, why: `The client contradicts themselves: ${c.what}.`, quotes: [c.a.quote, c.b.quote] });
  }
  const order = (q: Question) => q.priority * 10 + (q.id.startsWith("q-x-") ? -1 : q.kind === "unclear" ? 0 : 1);
  questions = questions.sort((a, b) => order(a) - order(b)).slice(0, 7);

  const status = { ...base.status };
  for (const c of conflicts) if (status[c.decision] === "confirmed") status[c.decision] = "unclear";
  const confirmed = lines.filter((l) => l.outcome === "confirmed").length;
  const brief: Brief = {
    ...base,
    lines,
    status,
    missing: DECISION_IDS.filter((d) => status[d] === "missing"),
    questions,
    counts: { confirmed, unclear: lines.length - confirmed, missing: DECISION_IDS.filter((d) => status[d] === "missing").length, questions: questions.length },
  };
  return { docs, verdicts: kept, brief, replies: results, conflicts };
}
