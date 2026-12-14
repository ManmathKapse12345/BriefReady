import { describe, expect, it } from "vitest";
import { analyzeThread } from "../src/core/thread";
import { parseReply, gapForAnswer, typeBare } from "../src/core/answers";
import { extractClaims, parseDates, parseAmounts } from "../src/core/claims";
import { findConflicts } from "../src/core/conflicts";
import { checkChange, freezeAgreed } from "../src/core/changes";
import { CHANGE_BASE, REPLY_BASE, runChangeEval, runConflictEval, runReplyEval } from "../src/eval/round3";

describe("answer-back: parsing", () => {
  const asked = [{ decision: "deadline" as const }, { decision: "pages" as const }, { decision: null }, { decision: "approver" as const }];
  it("maps numbered answers to the question with that number", () => {
    const items = parseReply("1. 28 January 2027\n2) 5 pages\n4: Priya", asked);
    expect(items.map((i) => [i.n, i.decision])).toEqual([[1, "deadline"], [2, "pages"], [4, "approver"]]);
  });
  it("does not read '5-6 pages' or '2.5 lakh' as an answer number", () => {
    const items = parseReply("5-6 pages\n2.5 lakh", asked);
    expect(items.every((i) => i.by === "none")).toBe(true);
  });
  it("a label wins over a number", () => {
    const [it] = parseReply("1. Budget: 50,000", asked);
    expect(it?.decision).toBe("limits");
  });
  it("attaches bullet lines to the previous answer", () => {
    const items = parseReply("2. Pages:\n  - Home\n  - About\n  - Contact", asked);
    expect(items).toHaveLength(1);
    expect(items[0]?.text).toContain("Contact");
  });
  it("types a bare date only when a deadline was asked", () => {
    const [d] = parseReply("15 January 2027", asked);
    expect(d && typeBare(d, asked)).toBe("deadline");
    const [e] = parseReply("15 January 2027", [{ decision: "pages" }]);
    expect(e && typeBare(e, [{ decision: "pages" }])).toBeNull();
  });
  it("concreteness of answers", () => {
    expect(gapForAnswer("deadline", "soon")).not.toBeNull();
    expect(gapForAnswer("deadline", "28 January 2027")).toBeNull();
    expect(gapForAnswer("approver", "Priya and Rahul")).not.toBeNull();
    expect(gapForAnswer("approver", "the team")).not.toBeNull();
    expect(gapForAnswer("done", "when we are happy")).not.toBeNull();
  });
});

describe("answer-back: thread", () => {
  const base = analyzeThread({ request: REPLY_BASE, replies: [] });
  it("a concrete answer fills only its own decision", () => {
    const a = analyzeThread({ request: REPLY_BASE, replies: [{ text: "1. 28 January 2027", asked: ["deadline"] }] });
    expect(a.brief.status.deadline).toBe("confirmed");
    for (const d of ["pages", "approver", "content", "limits", "done"] as const) expect(a.brief.status[d]).toBe(base.brief.status[d]);
    const line = a.brief.lines.find((l) => l.decision === "deadline" && l.outcome === "confirmed");
    expect(line?.quote).toBe("28 January 2027");
    expect(line?.doc).toBe(1);
  });
  it("the quote of a reply line is a word-for-word piece of the reply", () => {
    const reply = "1. We will send the photos by 10 January 2027, and Priya approves";
    const a = analyzeThread({ request: REPLY_BASE, replies: [{ text: reply, asked: ["content", "approver"] }] });
    for (const l of a.brief.lines.filter((x) => x.doc === 1)) expect(reply.includes(l.quote)).toBe(true);
  });
  it("a vague answer keeps the decision Unclear and the question comes back sharper, quoting the reply", () => {
    const a = analyzeThread({ request: REPLY_BASE, replies: [{ text: "1. soon", asked: ["deadline"] }] });
    expect(a.brief.status.deadline).toBe("unclear");
    const q = a.brief.questions.find((x) => x.decision === "deadline");
    expect(q?.text).toContain("“soon”");
    expect(q?.text).toContain("exact date");
  });
  it("keeps what an answer replaced as history", () => {
    const a = analyzeThread({ request: REPLY_BASE, replies: [{ text: "Deadline: 28 January 2027", asked: [] }] });
    const line = a.brief.lines.find((l) => l.decision === "deadline");
    expect(line?.earlier?.[0]?.quote).toMatch(/soon/i);
  });
  it("a Confirmed request line is never silently replaced", () => {
    const req = "We need a website for our shop. Launch by 20 March 2027.";
    const a = analyzeThread({ request: req, replies: [{ text: "Deadline: 5 April 2027", asked: [] }] });
    const quotes = a.brief.lines.filter((l) => l.decision === "deadline").map((l) => l.quote);
    expect(quotes.some((q) => q.includes("20 March 2027"))).toBe(true);
  });
  it("scripted eval: good answers fill, vague never confirm", () => {
    const r = runReplyEval();
    expect(r.good.filled).toBe(r.good.total);
    expect(r.good.leaked).toBe(0);
    expect(r.labelled.filled).toBe(r.labelled.total);
    expect(r.vague.confirmed).toBe(0);
    expect(r.vague.stillOpen).toBe(r.vague.total);
  });
});

describe("claims", () => {
  it("parses dates and amounts", () => {
    expect(parseDates("by 20 March 2027 or March 5").map((d) => d.canon)).toEqual(["2027-03-20", "XXXX-03-05"]);
    expect(parseAmounts("₹50,000 and 2 lakh and 40k").map((a) => a.value)).toEqual([50000, 200000, 40000]);
  });
  it("every claim quote is word for word in the text", () => {
    const t = "Launch by 20 March 2027. Budget is ₹50,000. Maybe 5 pages. Meera approves the design.";
    for (const c of extractClaims(t, 0)) expect(t.slice(c.span[0], c.span[1])).toBe(c.quote);
  });
});

describe("conflict flags", () => {
  it("flags contradictions and not legit text", () => {
    const r = runConflictEval();
    expect(r.flagged.hit).toBe(r.flagged.total);
    expect(r.legit.falseFlags).toBe(0);
    expect(r.labelled.falseFlags).toBe(0);
    expect(r.settled.stillFlagged).toBe(0);
  });
  it("both sides are quoted and the downgraded line is not Confirmed", () => {
    const req = "A website for my clinic. We want 5 pages. Pages: Home, About, Services, Gallery, Contact, Blog, FAQ.";
    const [c] = findConflicts([req]);
    expect(c && req.includes(c.a.quote) && req.includes(c.b.quote)).toBe(true);
    const a = analyzeThread({ request: req, replies: [] });
    expect(a.brief.status.pages).not.toBe("confirmed");
    expect(a.brief.questions.some((q) => q.id.startsWith("q-x-"))).toBe(true);
  });
  it("a reply that settles the point clears the flag", () => {
    const req = "We want 5 pages. Pages: Home, About, Services, Gallery, Contact, Blog, FAQ.";
    const a = analyzeThread({ request: req, replies: [{ text: "Pages: 7 pages: Home, About, Services, Gallery, Contact, Blog, FAQ", asked: [] }] });
    expect(a.conflicts).toHaveLength(0);
  });
});

describe("change-request check", () => {
  const frozen = freezeAgreed(analyzeThread({ request: CHANGE_BASE, replies: [] }));
  it("marks each ask correctly on the scripted messages", () => {
    const r = runChangeEval();
    expect(r.right).toBe(r.expected);
    expect(r.neutralFlags).toBe(0);
  });
  it("shows old and new side by side for a changed deadline", () => {
    const r = checkChange(frozen, "Can we move the launch to 5 April 2027?");
    const it = r.items.find((i) => i.kind === "changes");
    expect(it?.agreed).toContain("20 March 2027");
    expect(it?.quote).toContain("5 April 2027");
    expect(r.scopeChanged).toBe(true);
  });
  it("a message that repeats the brief changes nothing", () => {
    const r = checkChange(frozen, "Just confirming: 5 pages, Home, Menu, About, Gallery, Contact. Launch by 20 March 2027. Priya approves.");
    expect(r.scopeChanged).toBe(false);
  });
  it("every quote is from the message", () => {
    const m = "Please make it 8 pages. Also add a gift card page. Make it more modern.";
    for (const i of checkChange(frozen, m).items) expect(m.includes(i.quote)).toBe(true);
  });
});
