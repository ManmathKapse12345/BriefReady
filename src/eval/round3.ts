import { DEV, FRESH, HELD_OUT } from "./golden";
import { analyzeThread } from "../core/thread";
import { checkChange, freezeAgreed, type ChangeKind } from "../core/changes";
import { findConflicts, type ConflictKind } from "../core/conflicts";
import { DECISION_IDS, type DecisionId } from "../core/decisions";

/**
 * Round 3 scripted checks. SIMULATED: every case below was written by the AI that also wrote the engine,
 * so these numbers show the engine does what its authors expected, not how real clients write.
 */

/* ---------------- 1. Answer-back loop ---------------- */

export const REPLY_BASE = `Hi, we run a yoga studio in Mysore and need a website. We want it to look nice and be easy to use. We need it soon. Budget is flexible.`;

/** Concrete answers: each must fill its own decision (Confirmed) and change no other one. */
export const GOOD_ANSWERS: { id: string; decision: DecisionId; answer: string }[] = [
  { id: "a01", decision: "deadline", answer: "28 January 2027" },
  { id: "a02", decision: "deadline", answer: "We need it live by 15 February 2027." },
  { id: "a03", decision: "pages", answer: "5 pages: Home, Classes, Teachers, Pricing, Contact" },
  { id: "a04", decision: "pages", answer: "Home, About, Classes, Contact" },
  { id: "a05", decision: "limits", answer: "₹60,000 at most" },
  { id: "a06", decision: "limits", answer: "Rs 45,000 including hosting" },
  { id: "a07", decision: "approver", answer: "Priya" },
  { id: "a08", decision: "approver", answer: "Only I approve it" },
  { id: "a09", decision: "content", answer: "We will send the photos and logo by 10 January 2027" },
  { id: "a10", decision: "content", answer: "I will provide all text and photos" },
  { id: "a11", decision: "look", answer: "Green and white, like ashtanga.com" },
  { id: "a12", decision: "done", answer: "When it works on phones and Priya signs it off" },
  { id: "a13", decision: "done", answer: "Once the booking form emails us a request" },
  { id: "a14", decision: "features", answer: "Class booking, online payment and a contact form" },
];

/** Vague or non-answers: none may ever become Confirmed, and the question must come back. */
export const VAGUE_ANSWERS: { decision: DecisionId; answer: string }[] = [
  ...["soon", "ASAP", "as soon as possible", "before the festival season", "not sure", "will let you know", "flexible", "end of next month", "idk", "whenever you can"].map((answer) => ({ decision: "deadline" as const, answer })),
  ...["a few pages", "not many", "whatever is needed", "as discussed", "up to you", "the usual ones", "enough pages"].map((answer) => ({ decision: "pages" as const, answer })),
  ...["flexible", "reasonable", "we will see", "not sure", "a decent budget", "depends", "will tell you later"].map((answer) => ({ decision: "limits" as const, answer })),
  ...["the team", "management", "we will decide later", "everyone", "not decided", "whoever is free"].map((answer) => ({ decision: "approver" as const, answer })),
  ...["later", "will see", "tbd", "some photos", "as discussed"].map((answer) => ({ decision: "content" as const, answer })),
  ...["modern", "nice and clean", "professional", "up to you", "something good", "like the others"].map((answer) => ({ decision: "look" as const, answer })),
  ...["when it is good", "when we are happy", "tbd", "as discussed", "when it feels right"].map((answer) => ({ decision: "done" as const, answer })),
  ...["the usual things", "standard features", "the basics", "as discussed", "anything useful"].map((answer) => ({ decision: "features" as const, answer })),
];

/** Writes a reply that answers exactly one question, numbered by where it sits in the message that was sent. */
export function numberedReply(asked: DecisionId[], decision: DecisionId, answer: string): string | null {
  const n = asked.indexOf(decision) + 1;
  return n > 0 ? `${n}. ${answer}` : null;
}

export type ReplyRun = {
  good: { total: number; filled: number; leaked: number; misses: string[]; leaks: string[] };
  vague: { total: number; confirmed: number; stillOpen: number; confirmedList: string[] };
  /** vague.stillOpen counts vague answers that left the decision not Confirmed. */
  labelled: { total: number; filled: number };
};

export function runReplyEval(): ReplyRun {
  const base = analyzeThread({ request: REPLY_BASE, replies: [] });
  // A message that asks about every decision that is not already confirmed, in a fixed order.
  const asked = DECISION_IDS.filter((d) => base.brief.status[d] !== "confirmed");
  const good: ReplyRun["good"] = { total: 0, filled: 0, leaked: 0, misses: [], leaks: [] };
  const labelled: ReplyRun["labelled"] = { total: 0, filled: 0 };
  for (const g of GOOD_ANSWERS) {
    for (const mode of ["number", "label"] as const) {
      const text = mode === "number" ? numberedReply(asked, g.decision, g.answer) : `${LABELS[g.decision]}: ${g.answer}`;
      if (!text) continue;
      const a = analyzeThread({ request: REPLY_BASE, replies: [{ text, asked }] });
      const ok = a.brief.status[g.decision] === "confirmed";
      if (mode === "number") {
        good.total++;
        if (ok) good.filled++;
        else good.misses.push(`${g.id} ${g.decision}: ${g.answer}`);
        const changedElsewhere = DECISION_IDS.filter((d) => d !== g.decision && a.brief.status[d] !== base.brief.status[d]);
        // Extra decisions found inside the answer itself (like a date inside a content answer) are allowed; any other change is a leak.
        const leaks = changedElsewhere.filter((d) => !a.brief.lines.some((l) => l.decision === d && l.doc > 0));
        if (leaks.length) {
          good.leaked++;
          good.leaks.push(`${g.id}: ${leaks.join(",")}`);
        }
      } else {
        labelled.total++;
        if (ok) labelled.filled++;
      }
    }
  }
  const vague: ReplyRun["vague"] = { total: 0, confirmed: 0, stillOpen: 0, confirmedList: [] };
  for (const v of VAGUE_ANSWERS) {
    const text = numberedReply(asked, v.decision, v.answer);
    if (!text) continue;
    vague.total++;
    const a = analyzeThread({ request: REPLY_BASE, replies: [{ text, asked }] });
    const confirmed = a.brief.lines.some((l) => l.decision === v.decision && l.outcome === "confirmed" && l.doc > 0);
    if (confirmed) {
      vague.confirmed++;
      vague.confirmedList.push(`${v.decision}: ${v.answer}`);
    }
    if (a.brief.status[v.decision] !== "confirmed") vague.stillOpen++;
  }
  return { good, vague, labelled };
}

const LABELS: Record<DecisionId, string> = {
  deliverable: "Deliverable",
  pages: "Pages",
  features: "Features",
  content: "Content",
  look: "Look",
  deadline: "Deadline",
  done: "Done",
  approver: "Approver",
  limits: "Budget",
};

/* ---------------- 2. Conflict flags ---------------- */

export const CONFLICT_CASES: { id: string; kind: ConflictKind; text: string }[] = [
  { id: "x01", kind: "pages", text: "We need a website for our gym. We want 5 pages. Pages: Home, About, Services, Gallery, Contact, Blog, FAQ." },
  { id: "x02", kind: "pages", text: "Hi, a website for my clinic. Maybe 5 pages (home, about, services, gallery, contact, blog, pricing). Launch by 20 March 2027." },
  { id: "x03", kind: "pages", text: "We need 6 pages for the portfolio site. Our designer says the site will have 9 pages in total." },
  { id: "x04", kind: "deadline", text: "Website for our shop. Launch by 15 March 2027. Actually we need it live by 1 March 2027 for the festival." },
  { id: "x05", kind: "deadline", text: "The deadline is 10 April 2027. Please deliver by 25 April 2027 at the latest." },
  { id: "x06", kind: "deadline", text: "We want it ready by 20/03/2027. The owner wants delivery by 25 March 2027." },
  { id: "x07", kind: "amount", text: "Website for our school. Our budget is ₹50,000. We can spend ₹80,000 in total." },
  { id: "x08", kind: "amount", text: "Budget is 2 lakh for the project. The total cost should be 3 lakh." },
  { id: "x09", kind: "approver", text: "Meera will approve the final design. Rahul has the final say on the design." },
  { id: "x10", kind: "platform", text: "The site must be built on WordPress only. Please use Shopify for it." },
  { id: "x11", kind: "count", text: "We have 3 branches in Pune. The site should list all 5 branches with maps." },
  { id: "x12", kind: "deadline", text: "Hi, we need the app by 12 May 2027. Deliver it before 2 May 2027 please." },
];

/** Legit texts that look like conflicts but are not: must produce zero flags. */
export const LEGIT_CASES: { id: string; text: string }[] = [
  { id: "l01", text: "Draft by 10 March 2027, final delivery by 30 March 2027." },
  { id: "l02", text: "We need 5 to 7 pages. Pages: Home, About, Services, Gallery, Contact." },
  { id: "l03", text: "Up to 8 pages, probably 6 pages: Home, About, Services, Gallery, Contact, Blog." },
  { id: "l04", text: "Budget is ₹50,000. Hosting is ₹2,000 per month after launch." },
  { id: "l05", text: "Budget is ₹50,000, and maybe ₹10,000 extra later for a blog." },
  { id: "l06", text: "We are moving from Wix to WordPress. The new site is built on WordPress." },
  { id: "l07", text: "Meera approves the design and Rahul approves the content." },
  { id: "l08", text: "Photos by 1 March 2027. Site live by 30 March 2027." },
  { id: "l09", text: "5 pages: Home, About, Services, Gallery, Contact." },
  { id: "l10", text: "Start with 3 pages, then grow to 10 pages later." },
  { id: "l11", text: "Maintenance is ₹3,000 per month after launch. The build budget is ₹60,000." },
  { id: "l12", text: "We sell 12 products, with 3 featured on the home page." },
  { id: "l13", text: "Launch 20 March 2027. First demo on 5 March 2027. Review call on 10 March 2027." },
  { id: "l14", text: "Budget is ₹40,000, stretch up to ₹55,000 if the booking part is included." },
];

export type ConflictRun = {
  flagged: { total: number; hit: number; misses: string[] };
  legit: { total: number; falseFlags: number; list: string[] };
  labelled: { total: number; falseFlags: number; list: string[] };
  settled: { total: number; stillFlagged: number };
};

export function runConflictEval(): ConflictRun {
  const flagged: ConflictRun["flagged"] = { total: CONFLICT_CASES.length, hit: 0, misses: [] };
  for (const c of CONFLICT_CASES) {
    const got = findConflicts([c.text]);
    if (got.some((x) => x.kind === c.kind)) flagged.hit++;
    else flagged.misses.push(`${c.id} (${c.kind})`);
  }
  const legit: ConflictRun["legit"] = { total: LEGIT_CASES.length, falseFlags: 0, list: [] };
  for (const c of LEGIT_CASES) {
    const got = findConflicts([c.text]);
    if (got.length) {
      legit.falseFlags++;
      legit.list.push(`${c.id}: ${got.map((x) => x.kind).join(",")}`);
    }
  }
  const all = [...DEV, ...HELD_OUT, ...FRESH];
  const labelled: ConflictRun["labelled"] = { total: all.length, falseFlags: 0, list: [] };
  for (const g of all) {
    const got = findConflicts([g.text]);
    if (got.length) {
      labelled.falseFlags++;
      labelled.list.push(`${g.id}: ${got.map((x) => `${x.kind} ${x.a.quote} | ${x.b.quote}`).join(" ;; ")}`);
    }
  }
  // A reply that settles the point clears the flag.
  const settleReplies: Record<string, string> = {
    pages: "Pages: 7 pages: Home, About, Services, Gallery, Contact, Blog, FAQ",
    deadline: "Deadline: 20 March 2027",
    amount: "Budget: ₹60,000",
    approver: "Approver: Meera",
    platform: "Limits: WordPress only",
    count: "5 branches",
  };
  const settled: ConflictRun["settled"] = { total: 0, stillFlagged: 0 };
  for (const c of CONFLICT_CASES) {
    const reply = settleReplies[c.kind];
    if (!reply) continue;
    settled.total++;
    const flags = analyzeThread({ request: c.text, replies: [{ text: reply, asked: [] }] }).conflicts.filter((x) => x.kind === c.kind);
    if (flags.length) settled.stillFlagged++;
  }
  return { flagged, legit, labelled, settled };
}

/* ---------------- 3. Change-request check ---------------- */

export const CHANGE_BASE = `We need a website for our bakery. 5 pages: Home, Menu, About, Gallery, Contact. Launch by 20 March 2027. Budget is ₹60,000 at most. Priya approves the final design. We will send photos and the logo by 1 March 2027.`;

export const CHANGE_CASES: { id: string; message: string; expect: { has: string; kind: ChangeKind }[]; neutral?: boolean }[] = [
  { id: "c01", message: "Can we move the launch to 5 April 2027?", expect: [{ has: "5 April 2027", kind: "changes" }] },
  { id: "c02", message: "Please make it 8 pages.", expect: [{ has: "8 pages", kind: "changes" }] },
  { id: "c03", message: "Also add a gift card page.", expect: [{ has: "gift card", kind: "new" }] },
  { id: "c04", message: "Also add a Contact page.", expect: [{ has: "Contact", kind: "covered" }] },
  { id: "c05", message: "Launch by 20 March 2027 still works for us.", expect: [{ has: "20 March 2027", kind: "covered" }] },
  { id: "c06", message: "Can the homepage look more modern?", expect: [{ has: "modern", kind: "vague" }] },
  { id: "c07", message: "Priya will approve it.", expect: [{ has: "Priya", kind: "covered" }] },
  { id: "c08", message: "Now Rahul will approve the final design.", expect: [{ has: "Rahul", kind: "changes" }] },
  { id: "c09", message: "The budget is now ₹90,000 at most.", expect: [{ has: "90,000", kind: "changes" }] },
  { id: "c10", message: "Thanks, looking forward to it!", expect: [], neutral: true },
  {
    id: "c11",
    message: "Just confirming: 5 pages, Home, Menu, About, Gallery, Contact. Launch by 20 March 2027. Priya approves.",
    expect: [],
    neutral: true,
  },
  { id: "c12", message: "We will also need a WhatsApp chat button.", expect: [{ has: "WhatsApp", kind: "new" }] },
  { id: "c13", message: "Please use the logo we sent.", expect: [], neutral: true },
  { id: "c14", message: "Can we do 3 pages instead?", expect: [{ has: "3 pages", kind: "changes" }] },
  { id: "c15", message: "Please push the deadline to 10 April 2027. Also add a blog.", expect: [{ has: "10 April 2027", kind: "changes" }, { has: "blog", kind: "new" }] },
  { id: "c16", message: "Make the colours a bit better.", expect: [{ has: "better", kind: "vague" }] },
];

export type ChangeRun = {
  total: number;
  expected: number;
  right: number;
  wrong: string[];
  neutralTotal: number;
  neutralFlags: number;
  neutralList: string[];
};

export function runChangeEval(): ChangeRun {
  const frozen = freezeAgreed(analyzeThread({ request: CHANGE_BASE, replies: [] }));
  const r: ChangeRun = { total: CHANGE_CASES.length, expected: 0, right: 0, wrong: [], neutralTotal: 0, neutralFlags: 0, neutralList: [] };
  for (const c of CHANGE_CASES) {
    const rep = checkChange(frozen, c.message);
    for (const e of c.expect) {
      r.expected++;
      const hit = rep.items.find((i) => i.quote.toLowerCase().includes(e.has.toLowerCase()));
      if (hit?.kind === e.kind) r.right++;
      else r.wrong.push(`${c.id}: expected ${e.kind} for “${e.has}”, got ${hit?.kind ?? "nothing"}`);
    }
    if (c.neutral) {
      r.neutralTotal++;
      if (rep.scopeChanged) {
        r.neutralFlags++;
        r.neutralList.push(`${c.id}: ${rep.items.map((i) => `${i.kind} “${i.quote}”`).join(", ")}`);
      }
    }
  }
  return r;
}
