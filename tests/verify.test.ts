import { describe, expect, it } from "vitest";
import { verifyProposal } from "@/core/verify";
import type { Proposal } from "@/core/schema";

const text = "We need a website. Maybe 5 pages. Launch by 20 March 2027. Budget around 4 lakh. Our manager Priya signs off on everything. Make it nice.";
const P = (decision: Proposal["decision"], quote: string, value = quote, source: Proposal["source"] = "llm"): Proposal => ({ decision, quote, value, source });
const v = (p: Proposal) => verifyProposal(text, p, "t");

describe("G1: the quote must exist", () => {
  it("drops an invented quote", () => {
    const r = v(P("deadline", "Launch by 15 January 2027"));
    expect(r.outcome).toBe("dropped");
    expect(r.gates[0]).toMatchObject({ gate: "G1", ok: false });
  });
  it("drops a quote longer than 160 characters", () => {
    expect(v(P("features", "x".repeat(170))).outcome).toBe("dropped");
  });
  it("displays the client's words, not the proposer's casing or quotes", () => {
    const r = v(P("deadline", "“launch by 20 march 2027”"));
    expect(r.outcome).toBe("confirmed");
    expect(r.quote).toBe("Launch by 20 March 2027");
  });
});

describe("G2: vague wording is never Confirmed", () => {
  it("hedge word", () => {
    const r = v(P("pages", "Maybe 5 pages"));
    expect(r.outcome).toBe("unclear");
    expect(r.vague).toContain("maybe");
  });
  it("approximate amount", () => {
    expect(v(P("limits", "Budget around 4 lakh")).outcome).toBe("unclear");
  });
  it("style words do not matter for a deliverable", () => {
    expect(v(P("deliverable", "We need a website")).outcome).toBe("confirmed");
  });
  it("reviewing is not approving", () => {
    const t2 = "My wife will look at the design.";
    const r = verifyProposal(t2, P("approver", "My wife will look at the design"), "t");
    expect(r.outcome).toBe("unclear");
    expect(r.gap).toMatch(/final approval/);
  });
  it("a named person who signs off is Confirmed", () => {
    expect(v(P("approver", "Our manager Priya signs off on everything")).outcome).toBe("confirmed");
  });
});

describe("G3: numbers and dates must be the client's", () => {
  it("demotes and removes a value with an invented date", () => {
    const r = v(P("deadline", "Launch by 20 March 2027", "30 April 2027"));
    expect(r.outcome).toBe("unclear");
    expect(r.removedValue).toBe("30 April 2027");
    expect(r.quote).toBe("Launch by 20 March 2027");
  });
  it("accepts the same number written another way", () => {
    expect(v(P("limits", "Budget around 4 lakh", "4,00,000")).removedValue).toBeUndefined();
  });
});

describe("G4: the quote must be about the decision", () => {
  it("drops a real quote claimed for the wrong decision", () => {
    const r = v(P("approver", "Maybe 5 pages"));
    expect(r.outcome).toBe("dropped");
    expect(r.gates.find((g) => g.gate === "G4")?.ok).toBe(false);
  });
  it("is not applied to open-ended decisions", () => {
    expect(v(P("features", "Make it nice")).gates.find((g) => g.gate === "G4")?.ok).toBeNull();
  });
});

describe("invariant: a Confirmed line is always the client's words", () => {
  it("never shows model text", () => {
    const r = v(P("deadline", "launch by 20 march 2027", "something else entirely"));
    expect(text).toContain(r.quote);
  });
});
