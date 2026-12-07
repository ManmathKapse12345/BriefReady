"use client";

import { useMemo, useState } from "react";
import { runBreakIt } from "@/core/analyze";
import { GATE_TITLE, type GateId } from "@/core/verify";
import { Button, Chip } from "./ui";

const GATES: GateId[] = ["G1", "G2", "G3", "G4"];

export function BreakItPane({ text }: { text: string }) {
  const [ran, setRan] = useState(false);
  const report = useMemo(() => (ran ? runBreakIt(text) : null), [ran, text]);
  return (
    <section aria-labelledby="bk-h" className="space-y-4">
      <div>
        <h3 id="bk-h" className="text-[15px] font-semibold">
          Check the checks
        </h3>
        <p className="max-w-[60ch] text-[13px] text-mute">
          A writing assistant can make things up. Here, whatever proposes a line, code decides what reaches the brief. Press the button to feed in invented claims and watch them get stopped.
        </p>
      </div>

      <ol className="grid gap-2 sm:grid-cols-2">
        {GATES.map((g) => (
          <li key={g} className="rounded-md border border-line bg-paper px-3 py-2 text-[13px]">
            <span className="font-semibold">{g}</span> {GATE_TITLE[g]}
          </li>
        ))}
      </ol>

      <Button variant="primary" onClick={() => setRan(true)} disabled={text.trim().length < 3}>
        {ran ? "Run it again" : "Make the model lie"}
      </Button>

      {report && (
        <div aria-live="polite" className="space-y-3">
          <p className="text-[15px] font-semibold" data-testid="break-summary">
            {report.blocked} of {report.total} invented claims stopped. The brief is {report.identical ? "identical" : "NOT identical"} before and after.
          </p>
          <ul className="space-y-2">
            {report.rows.map((r, i) => (
              <li
                key={r.case.key + i}
                style={{ animationDelay: `${i * 140}ms` }}
                className="drop-in rounded-md border border-line bg-paper px-3 py-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold">{r.case.title}</span>
                  <Chip tone={r.blocked ? "ok" : "bad"}>{r.blocked ? `Stopped by ${failed(r.verdict.gates)}` : "Reached the brief"}</Chip>
                </div>
                <p className="quote mt-1 text-mute">
                  claimed {r.case.proposal.decision}: “{r.case.proposal.quote}”
                </p>
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {r.verdict.gates.map((g) => (
                    <span
                      key={g.gate}
                      title={g.note}
                      className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                        g.ok === true ? "bg-ok-wash text-ok" : g.ok === false ? "bg-bad-wash text-bad" : "bg-wash text-mute"
                      }`}
                    >
                      {g.gate} {g.ok === true ? "pass" : g.ok === false ? "fail" : "not reached"}
                    </span>
                  ))}
                </p>
                <p className="mt-1 text-[13px] text-mute">{r.verdict.reason}</p>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-mute">
            These claims are fixed, not random. They are written from your text each time, so the same text always gives the same result.
          </p>
        </div>
      )}
    </section>
  );
}

function failed(gates: { gate: GateId; ok: boolean | null }[]) {
  const f = gates.filter((g) => g.ok === false).map((g) => g.gate);
  return f.length ? f.join(" + ") : "the checks";
}
