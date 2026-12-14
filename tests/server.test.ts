import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { POST } from "@/app/api/analyze/route";
import { GET } from "@/app/api/health/route";
import { resetRateLimit } from "@/server/ratelimit";
import { SAMPLES } from "@/core/samples";

let server: Server;
let reply: (body: string, status: number) => void;
let seen: { auth?: string; body?: string } = {};
let next: { status: number; body: string }[] = [];

beforeEach(async () => {
  resetRateLimit();
  seen = {};
  next = [];
  server = createServer((req, res) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => {
      seen = { auth: req.headers.authorization, body: b };
      const n = next.shift() ?? { status: 200, body: "{}" };
      res.writeHead(n.status, { "content-type": "application/json" });
      res.end(n.body);
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as AddressInfo).port;
  process.env.LLM_BASE_URL = `http://127.0.0.1:${port}/v1`;
  process.env.LLM_API_KEY = "test-key";
  process.env.LLM_MODEL = "mock-model";
  reply = (body, status = 200) => next.push({ status, body });
});
afterEach(async () => {
  await new Promise<void>((r) => server.close(() => r()));
  delete process.env.LLM_BASE_URL;
  delete process.env.LLM_API_KEY;
  delete process.env.LLM_MODEL;
});

const post = (text: string, ip = "1.1.1.1") =>
  POST(new Request("http://x/api/analyze", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ text }) }));
const chat = (content: string) => JSON.stringify({ choices: [{ message: { content } }] });

describe("/api/analyze", () => {
  const text = SAMPLES[0]!.text;

  it("smart mode: returns proposals, masks emails, un-masks quotes", async () => {
    const t = text + " Email priya@acme.in to sign off.";
    reply(chat(JSON.stringify({ items: [{ decision: "approver", quote: "Email [email-1] to sign off", value: "[email-1]" }] })), 200);
    const r = await (await post(t)).json();
    expect(r.mode).toBe("smart");
    expect(r.proposals[0].quote).toBe("Email priya@acme.in to sign off");
    expect(seen.body).not.toContain("priya@acme.in");
    expect(seen.auth).toBe("Bearer test-key");
    expect(r.meta.masked).toBe(1);
  });

  it("digest counts what the gates did with the model's items", async () => {
    reply(chat(JSON.stringify({ items: [{ decision: "deadline", quote: "by 1 March 2027", value: "1 March 2027" }, { decision: "pages", quote: "Maybe 5 pages", value: "5" }] })), 200);
    const r = await (await post(text)).json();
    expect(r.digest).toMatchObject({ proposed: 2, dropped: 1, unclear: 1, confirmed: 0 });
  });

  it("falls back to rules-only when the model answers with an error", async () => {
    reply("{}", 500);
    reply("{}", 500);
    const r = await (await post(text)).json();
    expect(r).toMatchObject({ mode: "rules", reason: "llm-failed", kind: "http" });
  });

  it("falls back on garbage output without crashing", async () => {
    reply(chat("sorry, no json here"), 200);
    const r = await (await post(text)).json();
    expect(r.mode).toBe("smart");
    expect(r.proposals).toEqual([]);
  });

  it("retries without response_format when the provider refuses it", async () => {
    reply("{}", 400);
    reply(chat(JSON.stringify({ items: [] })), 200);
    const r = await (await post(text)).json();
    expect(r.mode).toBe("smart");
  });

  it("is rules-only and says why when no key is configured", async () => {
    delete process.env.LLM_API_KEY;
    const r = await (await post(text)).json();
    expect(r).toMatchObject({ mode: "rules", reason: "not-configured" });
  });

  it("rejects odd bodies with a plain 400 and never a stack trace", async () => {
    const send = (body: BodyInit | null, type = "application/json") =>
      POST(new Request("http://x/api/analyze", { method: "POST", headers: { "content-type": type, "x-forwarded-for": "9.9.9.9" }, body }));
    for (const [body, type] of [
      ["not json at all", "text/plain"],
      ["text=Need+a+website+for+my+bakery", "application/x-www-form-urlencoded"],
      [JSON.stringify({}), "application/json"],
      [JSON.stringify({ text: 12345678901 }), "application/json"],
      [JSON.stringify({ text: null }), "application/json"],
      [JSON.stringify(["Need a website for my bakery"]), "application/json"],
      [JSON.stringify({ text: "x".repeat(200_000) }), "application/json"],
      [null, "application/json"],
    ] as const) {
      const res = await send(body, type);
      expect(res.status, String(body).slice(0, 40)).toBe(400);
      const j = (await res.json()) as { error: string };
      expect(j.error).toBe("Send a request between 10 and 6000 characters.");
      expect(JSON.stringify(j)).not.toMatch(/at \w+ \(|node_modules/);
    }
  });

  it("rejects too-short and too-long input", async () => {
    expect((await post("hi")).status).toBe(400);
    expect((await post("x".repeat(6001))).status).toBe(400);
  });

  it("rate limits per visitor", async () => {
    process.env.RATE_LIMIT_PER_HOUR = "2";
    delete process.env.LLM_API_KEY;
    expect((await post(text, "9.9.9.9")).status).toBe(200);
    expect((await post(text, "9.9.9.9")).status).toBe(200);
    expect((await post(text, "9.9.9.9")).status).toBe(429);
    expect((await post(text, "8.8.8.8")).status).toBe(200);
    delete process.env.RATE_LIMIT_PER_HOUR;
  });
});

describe("/api/health", () => {
  it("reports whether a model is configured and never the key", async () => {
    const r = await GET().json();
    expect(r).toEqual({ ok: true, app: "briefready", llm: { configured: true, model: "mock-model" } });
    expect(JSON.stringify(r)).not.toContain("test-key");
  });
});
