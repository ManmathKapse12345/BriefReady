export type LlmConfig = { baseUrl: string; apiKey: string; model: string };

/** Reads the model settings from the environment only. Nothing is hard-coded, nothing is sent to the browser. */
export function readConfig(env: Record<string, string | undefined> = process.env): LlmConfig | null {
  const baseUrl = env.LLM_BASE_URL?.trim().replace(/\/+$/, "");
  const apiKey = env.LLM_API_KEY?.trim();
  const model = env.LLM_MODEL?.trim();
  if (!baseUrl || !apiKey || !model) return null;
  return { baseUrl, apiKey, model };
}

export const rateLimitPerHour = (env: Record<string, string | undefined> = process.env) => {
  const n = Number(env.RATE_LIMIT_PER_HOUR);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 30;
};
