import { z } from "zod";
import { DECISION_IDS } from "./decisions";

export const DecisionIdSchema = z.enum(DECISION_IDS);

/** What a proposer (rules or model) may say. It is a claim, not a verdict. */
export const ProposalSchema = z.object({
  decision: DecisionIdSchema,
  value: z.string().min(1).max(240),
  quote: z.string().min(1).max(400),
});

export const LlmOutputSchema = z.object({
  items: z.array(z.unknown()).max(60),
});

export type ProposalSource = "rules" | "llm" | "breakit" | "reply";

export type Proposal = z.infer<typeof ProposalSchema> & {
  source: ProposalSource;
  /** Rules only: exact offset of the quote in the request, to pick the right occurrence. */
  at?: number;
};
