import { describe, expect, it } from "vitest";
import { parseReply, suggestMove, type AnswerItem } from "@/core/answers";
import { DECISION_IDS, type DecisionId } from "@/core/decisions";
import { GOOD_ANSWERS } from "@/eval/round3";

const numbered = (text: string, decision: DecisionId): AnswerItem => ({ key: "0", span: [0, text.length], text, decision, by: "number", n: 1 });

const PLAIN: Record<"deadline" | "limits" | "pages", string[]> = {
  deadline: ["28 March 2027", "15/04/2027", "by 3 May 2027"],
  limits: ["₹60,000", "50k", "Rs 45,000 at most"],
  pages: ["5 pages", "Home, About, Menu, Contact", "six screens"],
};

describe("wrong-number warning", () => {
  for (const [kind, texts] of Object.entries(PLAIN) as [DecisionId, string[]][]) {
    for (const under of DECISION_IDS) {
      it(`${kind} answer typed under ${under}: ${under === kind ? "no warning" : `suggests ${kind}`}`, () => {
        for (const t of texts) expect(suggestMove(numbered(t, under)), t).toBe(under === kind ? null : kind);
      });
    }
  }

  it("no warning on any of the 14 good answers under their own question", () => {
    for (const g of GOOD_ANSWERS) expect(suggestMove(numbered(g.answer, g.decision)), g.id).toBeNull();
  });

  it("no warning for answers whose form says nothing, or that were labelled or moved by hand", () => {
    expect(suggestMove(numbered("Priya", "limits"))).toBeNull();
    expect(suggestMove(numbered("soon", "pages"))).toBeNull();
    expect(suggestMove(numbered("We will send the photos by 10 January 2027", "approver"))).toBeNull();
    expect(suggestMove({ ...numbered("28 March 2027", "limits"), by: "label" })).toBeNull();
    expect(suggestMove({ ...numbered("28 March 2027", "limits"), manual: true })).toBeNull();
  });

  it("works on a real parsed reply: a date typed under the budget number", () => {
    const items = parseReply("1. 28 March 2027\n2. 5 pages: Home, Classes, Teachers, Pricing, Contact", [{ decision: "limits" }, { decision: "pages" }]);
    expect(items.map((i) => [i.decision, suggestMove(i)])).toEqual([["limits", "deadline"], ["pages", null]]);
  });
});
