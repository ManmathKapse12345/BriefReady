import { z } from "zod";
import { analyze } from "@/core/analyze";
import { maskPii, unmask } from "@/core/mask";
import type { Proposal } from "@/core/schema";
import { rateLimitPerHour, readConfig } from "@/server/config";
import { LlmError, proposeWithLlm } from "@/server/llm";
import { allow } from "@/server/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 30;

const Body = z.object({ text: z.string().min(10).max(6000) });

/** Never logs the request text. */
export async function POST(req: Request): Promise<Response> {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Send a request between 10 and 6000 characters." }, { status: 400 });
  }
  const { text } = parsed.data;

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allow(ip, rateLimitPerHour())) {
    return Response.json({ error: "Too many requests this hour. Rules-only mode still works in your browser." }, { status: 429 });
  }

  const cfg = readConfig();
  if (!cfg) return Response.json({ mode: "rules", reason: "not-configured", proposals: [] });

  const masked = maskPii(text);
  try {
    const r = await proposeWithLlm(cfg, masked.masked);
    const proposals: Proposal[] = r.proposals.map((p) => ({ ...p, quote: unmask(p.quote, masked.table), value: unmask(p.value, masked.table) }));
    const a = analyze(text, proposals);
    const mine = a.verdicts.filter((v) => v.proposal.source === "llm");
    return Response.json({
      mode: "smart",
      proposals,
      meta: { ms: r.ms, skipped: r.skipped, model: cfg.model, masked: masked.count },
      digest: {
        proposed: mine.length,
        confirmed: mine.filter((v) => v.outcome === "confirmed").length,
        unclear: mine.filter((v) => v.outcome === "unclear").length,
        dropped: mine.filter((v) => v.outcome === "dropped").length,
      },
    });
  } catch (e) {
    const kind = e instanceof LlmError ? e.kind : "network";
    return Response.json({ mode: "rules", reason: "llm-failed", kind, proposals: [] });
  }
}
