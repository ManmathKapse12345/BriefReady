const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, { count: number; reset: number }>();

/** Best-effort, per server instance. Stops one visitor from draining the model budget. */
export function allow(key: string, limit: number, now = Date.now()): boolean {
  const cur = hits.get(key);
  if (!cur || cur.reset <= now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    return true;
  }
  if (cur.count >= limit) return false;
  cur.count++;
  return true;
}

export const resetRateLimit = () => hits.clear();
