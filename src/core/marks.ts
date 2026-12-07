import type { Span } from "./text";

export type MarkLine = { id: string; span: Span; outcome: "confirmed" | "unclear" };
export type Seg = { start: number; end: number; ids: string[]; tone: "none" | "ok" | "warn" };

/** Cuts the request into pieces so each piece knows which brief lines point at it. */
export function buildSegments(text: string, lines: MarkLine[]): Seg[] {
  const cuts = new Set<number>([0, text.length]);
  for (const l of lines) {
    cuts.add(Math.max(0, l.span[0]));
    cuts.add(Math.min(text.length, l.span[1]));
  }
  const sorted = [...cuts].sort((a, b) => a - b);
  const out: Seg[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i] as number;
    const end = sorted[i + 1] as number;
    if (end <= start) continue;
    const here = lines.filter((l) => l.span[0] <= start && l.span[1] >= end);
    out.push({
      start,
      end,
      ids: here.map((l) => l.id),
      tone: here.length === 0 ? "none" : here.some((l) => l.outcome === "unclear") ? "warn" : "ok",
    });
  }
  return out;
}
