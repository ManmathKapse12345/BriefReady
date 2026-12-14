/**
 * Fires 50 parallel requests at /api/analyze on a running app and prints status counts, slowest time and headers.
 * Start the app first (npm run build && npx next start -p 3100), then: npx tsx scripts/load-check.ts http://localhost:3100
 * Every request comes from one address, so the 30-per-hour limit is expected to answer the rest with 429.
 */
const base = process.argv[2] ?? "http://localhost:3100";
const N = 50;

async function main() {
  const body = JSON.stringify({ text: "Need a 5 page website for my bakery. Launch by 20 March 2027. Budget is ₹60,000 at most." });
  const t0 = performance.now();
  const results = await Promise.all(
    Array.from({ length: N }, async () => {
      const s = performance.now();
      const r = await fetch(`${base}/api/analyze`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7" }, body });
      const j = (await r.json()) as { error?: string; mode?: string };
      return { status: r.status, ms: performance.now() - s, msg: j.error ?? j.mode ?? "", headers: r.headers };
    }),
  );
  const counts: Record<string, number> = {};
  for (const r of results) counts[`${r.status} ${r.msg}`] = (counts[`${r.status} ${r.msg}`] ?? 0) + 1;
  const h = results[0]!.headers;
  const lines = [
    `LOAD CHECK  MEASURED by scripts/load-check.ts: ${N} parallel POST /api/analyze to ${base} (next start, one machine, one client address).`,
    ...Object.entries(counts).map(([k, v]) => `  ${v} x ${k}`),
    `  slowest ${Math.max(...results.map((r) => r.ms)).toFixed(0)} ms, all done in ${(performance.now() - t0).toFixed(0)} ms`,
    `  headers: access-control-allow-origin=${h.get("access-control-allow-origin") ?? "(none)"}, x-powered-by=${h.get("x-powered-by") ?? "(none)"}, content-type=${h.get("content-type")}`,
  ];
  console.log(lines.join("\n"));
}
void main();
