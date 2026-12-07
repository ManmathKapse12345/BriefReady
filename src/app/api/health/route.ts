import { readConfig } from "@/server/config";

export const runtime = "nodejs";

export function GET(): Response {
  const cfg = readConfig();
  return Response.json({ ok: true, app: "briefready", llm: cfg ? { configured: true, model: cfg.model } : { configured: false } });
}
