import { CHANGE_BASE, CONFLICT_CASES, REPLY_BASE } from "@/eval/round3";

/** Ready data for the first-screen guide: one per Round 3 improvement. All made up, taken from the eval fixtures. */
export const DEMOS = {
  replies: {
    request: REPLY_BASE,
    // Numbered like the questions the app asks for this request: 1 deadline, 2 budget, 4 pages. Answer 2 stays vague on purpose.
    reply: "1. 28 March 2027\n2. whatever is reasonable\n4. 5 pages: Home, Classes, Teachers, Gallery, Contact",
  },
  conflicts: {
    // CONFLICT_CASES x04 (two launch dates) and x08 (two amounts), joined.
    request: `${CONFLICT_CASES.find((c) => c.id === "x04")!.text} ${CONFLICT_CASES.find((c) => c.id === "x08")!.text}`,
  },
  changes: {
    request: CHANGE_BASE,
    // CHANGE_CASES c01, c03 and c02 in one message: a changed date, a new page, a changed page count.
    message: "Can we move the launch to 5 April 2027? Also add a gift card page. Please make it 8 pages.",
  },
} as const;
