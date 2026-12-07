import { DECISION_IDS, type DecisionId } from "./decisions";
import { ProposalSchema, type Proposal } from "./schema";

/** Pulls a JSON value out of a model reply, tolerating code fences and stray text around it. */
export function extractJson(raw: string): unknown {
  const t = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a !== -1 && b > a) {
      try {
        return JSON.parse(t.slice(a, b + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const isDecision = (s: string): s is DecisionId => (DECISION_IDS as readonly string[]).includes(s);

/** Accepts {items:[...]} or a bare array. Bad items are skipped and counted, never repaired. */
export function parseLlmItems(raw: unknown): { proposals: Proposal[]; skipped: number } {
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown }).items)
      ? ((raw as { items: unknown[] }).items)
      : [];
  const proposals: Proposal[] = [];
  let skipped = 0;
  for (const item of list.slice(0, 60)) {
    if (!item || typeof item !== "object") {
      skipped++;
      continue;
    }
    const o = item as Record<string, unknown>;
    const decision = typeof o.decision === "string" ? o.decision.trim().toLowerCase() : "";
    const quote = typeof o.quote === "string" ? o.quote : "";
    const value = typeof o.value === "string" && o.value.trim() ? o.value : quote;
    const parsed = ProposalSchema.safeParse({ decision, value, quote });
    if (!parsed.success || !isDecision(decision)) {
      skipped++;
      continue;
    }
    proposals.push({ ...parsed.data, source: "llm" });
  }
  return { proposals, skipped };
}
