import { extractJson, parseLlmItems } from "@/core/llm-parse";
import { SYSTEM_PROMPT, userPrompt } from "@/core/prompt";
import type { Proposal } from "@/core/schema";
import type { LlmConfig } from "./config";

export class LlmError extends Error {
  constructor(
    message: string,
    readonly kind: "timeout" | "http" | "empty" | "network",
  ) {
    super(message);
  }
}

type Fetch = typeof fetch;
const TIMEOUT_MS = 20_000;

async function once(cfg: LlmConfig, body: object, doFetch: Fetch): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    return await doFetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
  } catch (e) {
    if (ctl.signal.aborted) throw new LlmError("The model took too long to answer.", "timeout");
    throw new LlmError("The model could not be reached.", "network");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asks an OpenAI-compatible chat endpoint for proposals. The reply is only ever parsed into
 * proposals. Nothing it says is trusted: verify.ts decides what survives.
 */
export async function proposeWithLlm(
  cfg: LlmConfig,
  maskedText: string,
  doFetch: Fetch = fetch,
): Promise<{ proposals: Proposal[]; skipped: number; ms: number }> {
  const started = Date.now();
  const base = {
    model: cfg.model,
    temperature: 0,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt(maskedText) },
    ],
  };
  let res = await once(cfg, { ...base, response_format: { type: "json_object" } }, doFetch);
  if (res.status === 400) res = await once(cfg, base, doFetch); // some providers refuse response_format
  if (res.status === 429 || res.status >= 500) res = await once(cfg, base, doFetch); // one retry
  if (!res.ok) throw new LlmError(`The model service answered ${res.status}.`, "http");

  const data = (await res.json().catch(() => null)) as { choices?: { message?: { content?: unknown } }[] } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new LlmError("The model sent an empty reply.", "empty");
  const { proposals, skipped } = parseLlmItems(extractJson(content));
  return { proposals, skipped, ms: Date.now() - started };
}
