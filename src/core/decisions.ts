export const DECISION_IDS = [
  "deliverable",
  "pages",
  "features",
  "content",
  "look",
  "deadline",
  "done",
  "approver",
  "limits",
] as const;

export type DecisionId = (typeof DECISION_IDS)[number];

export type DecisionMeta = {
  id: DecisionId;
  label: string;
  short: string;
  priority: 1 | 2 | 3;
  ask: string;
  why: string;
  /** Question when the client's own wording is vague. {q} is replaced by the quote. */
  askVague: string;
};

export const PRIORITY_LABEL: Record<1 | 2 | 3, string> = {
  1: "P1 · before quoting",
  2: "P2 · before starting",
  3: "P3 · during the work",
};

export const DECISIONS: Record<DecisionId, DecisionMeta> = {
  deliverable: {
    id: "deliverable",
    label: "What is being built",
    short: "Deliverable",
    priority: 1,
    ask: "What exactly should be delivered at the end?",
    askVague: "You wrote “{q}”. What exactly should be delivered at the end?",
    why: "The quote and the plan depend on it.",
  },
  pages: {
    id: "pages",
    label: "Pages or screens",
    short: "Pages",
    priority: 2,
    ask: "Which pages or screens do you need?",
    askVague: "You wrote “{q}”. Which pages or screens exactly?",
    why: "Pages set how much design and build work there is.",
  },
  features: {
    id: "features",
    label: "Features",
    short: "Features",
    priority: 2,
    ask: "What should people be able to do on it?",
    askVague: "You wrote “{q}”. Which features do you need? A short list is enough.",
    why: "Features decide the effort and the price.",
  },
  content: {
    id: "content",
    label: "Content and assets (who provides)",
    short: "Content owner",
    priority: 2,
    ask: "Who will provide the text, photos and logo, and by when?",
    askVague: "You wrote “{q}”. Who provides the text, photos and logo, and by when?",
    why: "Late content is a common cause of delay.",
  },
  look: {
    id: "look",
    label: "Look and feel",
    short: "Look and feel",
    priority: 3,
    ask: "Can you share two or three examples you like, or your brand colours?",
    askVague: "You wrote “{q}”. Can you share two or three examples you like, or your brand colours?",
    why: "Style words mean different things to different people.",
  },
  deadline: {
    id: "deadline",
    label: "Deadline",
    short: "Deadline",
    priority: 1,
    ask: "By which date must it be delivered?",
    askVague: "You wrote “{q}”. By which exact date must it be delivered?",
    why: "A date sets the price and the order of work.",
  },
  done: {
    id: "done",
    label: "What “done” means",
    short: "Done means",
    priority: 1,
    ask: "How will you decide that the work is finished and accepted?",
    askVague: "You wrote “{q}”. How will you check that this is achieved?",
    why: "Without a test of done, the work can go on forever.",
  },
  approver: {
    id: "approver",
    label: "Who approves",
    short: "Approver",
    priority: 2,
    ask: "Who gives the final yes on designs and delivery?",
    askVague: "You wrote “{q}”. Who gives the final yes on designs and delivery?",
    why: "A late extra approver causes rework.",
  },
  limits: {
    id: "limits",
    label: "Budget and limits",
    short: "Limits, budget",
    priority: 1,
    ask: "What budget range and technical limits should I work within?",
    askVague: "You wrote “{q}”. What budget range or hard limit does that mean in numbers?",
    why: "The budget decides which approach is realistic.",
  },
};

export const DECISION_LIST: DecisionMeta[] = DECISION_IDS.map((id) => DECISIONS[id]);
