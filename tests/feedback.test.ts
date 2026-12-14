import { describe, expect, it } from "vitest";
import { FEEDBACK_HEAD, formatFeedback, parseFeedback, type Feedback } from "@/core/feedback";

// Made-up ratings; no tester's text.
const sample: Feedback = {
  lines: [
    { decision: "deliverable", outcome: "confirmed", rating: "right", note: "", quote: "a website for my bakery, mail me at a@b.com" },
    { decision: "deadline", outcome: "unclear", rating: "wrong", note: "it said | ASAP\nthat is clear to me" },
  ],
  missing: [
    { decision: "approver", missed: false, note: "" },
    { decision: "limits", missed: true, note: "budget was in line 3" },
  ],
  questions: [
    { decision: "deadline", rating: "useful" },
    { decision: "limits", rating: "not-useful" },
  ],
  note: "quick to use",
  text: "Need a website.\nCall 9876543210 | thanks \\ bye",
};

describe("tester result block", () => {
  it("round-trips ratings and keeps text out unless the tester opts in", () => {
    const block = formatFeedback(sample, false);
    expect(block.startsWith(FEEDBACK_HEAD)).toBe(true);
    expect(block).not.toContain("bakery");
    expect(block).not.toContain("Need a website");
    const { blocks, rejected } = parseFeedback(block);
    expect(rejected).toEqual([]);
    expect(blocks).toHaveLength(1);
    const b = blocks[0]!;
    expect(b.lines.map((l) => [l.decision, l.outcome, l.rating])).toEqual([["deliverable", "confirmed", "right"], ["deadline", "unclear", "wrong"]]);
    expect(b.lines[1]!.note).toBe("it said ASAP that is clear to me");
    expect(b.missing).toEqual([{ decision: "approver", missed: false, note: "" }, { decision: "limits", missed: true, note: "budget was in line 3" }]);
    expect(b.questions.map((q) => q.rating)).toEqual(["useful", "not-useful"]);
    expect(b.note).toBe("quick to use");
    expect(b.text).toBeUndefined();
    expect(b.lines[0]!.quote).toBeUndefined();
  });

  it("with consent, includes the text and quotes, masked", () => {
    const block = formatFeedback(sample, true);
    expect(block).not.toContain("a@b.com");
    expect(block).not.toContain("9876543210");
    const b = parseFeedback(block).blocks[0]!;
    expect(b.text).toContain("Need a website.\nCall");
    expect(b.text).toContain("\\ bye");
    expect(b.lines[0]!.quote).toContain("a website for my bakery");
  });

  it("reads several blocks with chat noise around them, skips EXAMPLE blocks", () => {
    const file = `[10:03, 15/12] Riya: here you go\n${formatFeedback(sample, false)}\nthanks!\n${FEEDBACK_HEAD} EXAMPLE\nline|pages|confirmed|right|\nEND\n${formatFeedback(sample, false)}`;
    const r = parseFeedback(file);
    expect(r.blocks).toHaveLength(2);
    expect(r.examples).toBe(1);
    expect(r.rejected).toEqual([]);
  });

  it("rejects malformed blocks whole instead of half-reading them", () => {
    const good = formatFeedback(sample, false);
    const cases = [
      "BRIEFREADY TEST v0\nline|pages|confirmed|right|\nEND", // old version
      `${FEEDBACK_HEAD}\nline|pages|confirmed|right|`, // cut off before END
      `${FEEDBACK_HEAD}\nline|budget|confirmed|right|\nEND`, // unknown decision
      `${FEEDBACK_HEAD}\nline|pages|missing|right|\nEND`, // bad outcome
      `${FEEDBACK_HEAD}\nline|pages|confirmed|maybe|\nEND`, // bad rating
      `${FEEDBACK_HEAD}\nquestion|pages|great\nEND`, // bad question rating
      `${FEEDBACK_HEAD}\nquote|pages|hello\nEND`, // quote with no line
      `${FEEDBACK_HEAD}\nscore|10\nEND`, // unknown row
    ];
    for (const c of cases) {
      const r = parseFeedback(`${c}\n${good}`);
      expect(r.rejected, c).toHaveLength(1);
      expect(r.blocks, c).toHaveLength(1); // the good block after it still counts
    }
    expect(parseFeedback("").blocks).toEqual([]);
    expect(parseFeedback("hello, the app was nice").rejected).toEqual([]);
  });
});

describe("tally", () => {
  it("counts lines rated Wrong while Confirmed, says when n is too small, and lists rejects", async () => {
    const { tallyFeedback } = await import("@/eval/tally");
    const a = formatFeedback(sample, false);
    const bad = `${FEEDBACK_HEAD}\nline|pages|confirmed|maybe|\nEND`;
    const out = tallyFeedback([
      { name: "a.txt", raw: `${a}\n${a}` },
      { name: "b.txt", raw: bad },
      { name: "EXAMPLE.txt", raw: `${FEEDBACK_HEAD} EXAMPLE\nline|pages|confirmed|wrong|\nEND` },
      { name: "TESTER_MESSAGE.txt", raw: "Hi, please test this." },
    ]);
    expect(out).toContain("MEASURED");
    expect(out).toContain("n = 2 requests from 1 tester.");
    expect(out).toContain("Too few to generalise");
    expect(out).toContain("Lines rated: 4 (Right 2, Wrong 2); share Right 50%");
    expect(out).toContain("Lines rated Wrong while the app said Confirmed: 0");
    expect(out).toContain('said "it missed something" on 2');
    expect(out).toContain("Skipped EXAMPLE blocks: 1. Rejected blocks: 1");
    expect(out).toContain("b.txt");
  });
});

describe("brief export", () => {
  it("includes contradictions with the question that settles each", async () => {
    const { analyzeThread } = await import("@/core/thread");
    const { docToMarkdown, toDoc } = await import("@/core/compile");
    const { DEMOS } = await import("@/core/demos");
    const a = analyzeThread({ request: DEMOS.conflicts.request, replies: [] });
    const md = docToMarkdown(toDoc(a.brief), DEMOS.conflicts.request, [], a.conflicts);
    expect(a.conflicts).toHaveLength(2);
    expect(md).toContain("## Contradictions");
    for (const c of a.conflicts) expect(md).toContain(c.question);
    expect(docToMarkdown(toDoc(a.brief), DEMOS.conflicts.request)).not.toContain("## Contradictions");
  });
});
