import { describe, expect, it } from "vitest";
import { DEV, HELD_OUT, NOISE, goldFor } from "@/eval/golden";
import { CONFIGS, nullTest, score } from "@/eval/metrics";

describe("labelled sets", () => {
  it("every gold string has nine valid letters", () => {
    for (const it of [...DEV, ...HELD_OUT]) {
      expect(it.gold).toMatch(/^[CUM]{9}$/);
      expect(Object.keys(goldFor(it.gold))).toHaveLength(9);
    }
  });
  it("ids are unique and sets are labelled", () => {
    const ids = [...DEV, ...HELD_OUT].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEV.every((i) => i.set === "dev")).toBe(true);
    expect(HELD_OUT.every((i) => i.set === "held-out")).toBe(true);
  });
});

describe("regression guards (the app must stay conservative)", () => {
  const full = CONFIGS[0]!;
  for (const [name, items] of [["dev", DEV], ["held-out", HELD_OUT]] as const) {
    it(`${name}: no Confirmed line the labels do not call Confirmed`, () => {
      expect(score(items, full).falseConfirmed).toBe(0);
    });
    it(`${name}: no Confirmed line outside the client's words`, () => {
      expect(score(items, full).unsupportedLines).toBe(0);
    });
    it(`${name}: no invented claim reaches Confirmed`, () => {
      const s = score(items, full);
      expect(s.inventedConfirmed).toBe(0);
      expect(s.inventedTotal).toBeGreaterThan(30);
    });
  }
  it("dropping a gate lets bad claims through (each gate earns its place)", () => {
    const all = [...DEV, ...HELD_OUT];
    expect(score(all, CONFIGS[1]!).inventedConfirmed).toBeGreaterThan(0); // no G1
    expect(score(all, CONFIGS[2]!).falseConfirmed).toBeGreaterThan(0); // no G2
    expect(score(all, CONFIGS[3]!).inventedConfirmed).toBeGreaterThan(0); // no G3
    expect(score(all, CONFIGS[4]!).inventedConfirmed).toBeGreaterThan(0); // no G4
  });
  it("null test: noise produces an empty brief", () => {
    const n = nullTest(NOISE);
    expect(n.linesFound).toBe(0);
    expect(n.allMissing).toBe(n.texts);
  });
});
