"use client";

import { useCallback, useEffect, useState } from "react";
import { runBreakIt } from "@/core/analyze";
import { SAMPLES } from "@/core/samples";
import { DEV, HELD_OUT, NOISE } from "@/eval/golden";
import { CONFIGS, nullTest, pct, score, type Score } from "@/eval/metrics";
import { Button, Chip } from "./ui";

type Result = {
  ms: number;
  at: string;
  dev: Score[];
  held: Score[];
  nul: ReturnType<typeof nullTest>;
  breakIt: { blocked: number; total: number; identical: boolean };
};

function compute(): Result {
  const t0 = performance.now();
  const dev = CONFIGS.map((c) => score(DEV, c));
  const held = CONFIGS.map((c) => score(HELD_OUT, c));
  let blocked = 0;
  let total = 0;
  let identical = true;
  for (const s of SAMPLES) {
    const r = runBreakIt(s.text);
    blocked += r.blocked;
    total += r.total;
    identical &&= r.identical;
  }
  return { ms: Math.round(performance.now() - t0), at: new Date().toLocaleTimeString(), dev, held, nul: nullTest(NOISE), breakIt: { blocked, total, identical } };
}

export function AssuranceRun() {
  const [r, setR] = useState<Result | null>(null);
  const run = useCallback(() => setR(compute()), []);
  useEffect(run, [run]);
  if (!r) return <p className="text-mute">Running the checks…</p>;

  const fullDev = r.dev[0] as Score;
  const fullHeld = r.held[0] as Score;
  const lines = fullDev.unsupportedLines + fullHeld.unsupportedLines;
  const invented = fullDev.inventedTotal + fullHeld.inventedTotal;
  const inventedIn = fullDev.inventedConfirmed + fullHeld.inventedConfirmed;

  return (
    <div className="space-y-8" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3">
        <Chip tone="ok">MEASURED</Chip>
        <span className="text-[13px] text-mute" data-testid="ran-at">
          Ran just now in this browser, no network, {r.ms} ms ({r.at}).
        </span>
        <Button onClick={run}>Run again</Button>
      </div>

      <section aria-labelledby="a-h" className="space-y-3">
        <h2 id="a-h" className="text-lg font-semibold">
          1. Does the brief stay honest?
        </h2>
        <Table
          head={["Check", "Result", "Out of"]}
          rows={[
            ["Confirmed lines that are not word for word in the request", String(lines), `${fullDev.predictedConfirmed + fullHeld.predictedConfirmed} Confirmed lines`],
            ["Invented claims (from a simulated careless model) that reached Confirmed", String(inventedIn), `${invented} claims`],
            [`“Make the model lie” claims stopped, on the ${SAMPLES.length} sample requests`, `${r.breakIt.blocked}`, `${r.breakIt.total} claims`],
            ["Examples where the brief changed after the lies went in", r.breakIt.identical ? "0" : "≥1", `${SAMPLES.length} examples`],
            ["Brief lines found in text that contains no request", String(r.nul.linesFound), `${r.nul.texts} noise texts`],
          ]}
          testid="honest"
        />
      </section>

      <section aria-labelledby="b-h" className="space-y-3">
        <h2 id="b-h" className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          2. How close is it to a careful reviewer?
          <Chip tone="warn">SIMULATED</Chip>
        </h2>
        <p className="max-w-[72ch] text-[13px] text-mute">
          {DEV.length + HELD_OUT.length} hand-made requests, each labelled Confirmed, Unclear or Missing for all nine decisions. The labels were written by the same AI that wrote the rules, so this is a smoke test, not proof of accuracy.
        </p>
        <Table
          head={["Set", "Agree with labels", "Called Confirmed wrongly", "Of Confirmed, right", "Of true Confirmed, found"]}
          rows={[
            [`Dev set: ${DEV.length} requests, used to tune the rules`, pct(fullDev.agree, fullDev.cells), `${fullDev.falseConfirmed} of ${fullDev.predictedConfirmed}`, pct(fullDev.confirmedHit, fullDev.predictedConfirmed), pct(fullDev.confirmedHit, fullDev.goldConfirmed)],
            [`Held-out set: ${HELD_OUT.length} requests, run once after the rules were frozen`, pct(fullHeld.agree, fullHeld.cells), `${fullHeld.falseConfirmed} of ${fullHeld.predictedConfirmed}`, pct(fullHeld.confirmedHit, fullHeld.predictedConfirmed), pct(fullHeld.confirmedHit, fullHeld.goldConfirmed)],
          ]}
          testid="accuracy"
        />
        <details className="rounded-md border border-line bg-paper px-3 py-2 text-[13px]">
          <summary className="cursor-pointer font-medium">Every miss on the held-out set ({fullHeld.misses.length})</summary>
          <ul className="mt-2 space-y-1">
            {fullHeld.misses.map((m, i) => (
              <li key={i} className="quote">
                {m.id} · {m.decision}: labelled {m.gold}, app said {m.got}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-mute">The app errs toward Unclear and Missing. That is intended: a wrong Confirmed costs more than a missed one.</p>
        </details>
      </section>

      <section aria-labelledby="c-h" className="space-y-3">
        <h2 id="c-h" className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          3. Does each check earn its place?
          <Chip tone="warn">SIMULATED</Chip>
        </h2>
        <p className="max-w-[72ch] text-[13px] text-mute">
          Each row switches one check off and runs the same {DEV.length + HELD_OUT.length} requests plus the same invented claims. Bigger numbers mean the check was stopping real problems.
        </p>
        <Table
          head={["Setup", "Called Confirmed wrongly", "Invented claims Confirmed", "Lines not in the request"]}
          rows={CONFIGS.map((c, i) => {
            const d = r.dev[i] as Score;
            const h = r.held[i] as Score;
            return [c.name, String(d.falseConfirmed + h.falseConfirmed), `${d.inventedConfirmed + h.inventedConfirmed} of ${d.inventedTotal + h.inventedTotal}`, String(d.unsupportedLines + h.unsupportedLines)];
          })}
          testid="ablation"
        />
      </section>

      <section aria-labelledby="d-h" className="space-y-2 rounded-xl border border-line bg-paper p-4">
        <h2 id="d-h" className="text-lg font-semibold">
          What this page does not show
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-[14px]">
          <li>Smart mode (the AI model) is not scored here. Its lines go through the same four checks, but its accuracy has not been measured. <Chip tone="neutral">PLANNED</Chip></li>
          <li>No real client requests have been labelled by people yet. A published reliability report on real requests is a Round 3 item. <Chip tone="neutral">PLANNED</Chip></li>
          <li>The dev set was used to tune the rules, so its score is optimistic. The held-out set is small ({HELD_OUT.length} requests) and was written by the same author as the rules.</li>
          <li>“Invented claims” come from a fixed, simulated careless model, not from a real one.</li>
        </ul>
        <p className="pt-1 text-[13px] text-mute">
          Reproduce outside the browser with <code className="quote">npm run eval</code>. The first held-out run is saved in <code className="quote">eval/results/heldout-first-run.txt</code>.
        </p>
      </section>
    </div>
  );
}

function Table({ head, rows, testid }: { head: string[]; rows: string[][]; testid: string }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-paper">
      <table className="w-full min-w-[560px] text-left text-[14px]" data-testid={testid}>
        <thead>
          <tr className="border-b border-line bg-wash text-[13px]">
            {head.map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {row.map((cell, j) => (
                <td key={j} className={`px-3 py-2 ${j > 0 ? "tabular-nums" : ""}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
