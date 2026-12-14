"use client";

import { useMemo } from "react";
import { buildSegments } from "@/core/marks";
import type { BriefLine } from "@/core/compile";
import { SAMPLES } from "@/core/samples";
import { Button } from "./ui";

type Props = {
  text: string;
  onText: (t: string) => void;
  /** Starts a new thread: used by the examples and "Paste your own". */
  onReplace?: (t: string) => void;
  lines: BriefLine[];
  activeId: string | null;
  onActive: (id: string | null) => void;
  editing: boolean;
  onEditing: (e: boolean) => void;
};

export function RequestPane({ text, onText, onReplace, lines, activeId, onActive, editing, onEditing }: Props) {
  const segs = useMemo(() => buildSegments(text, lines), [text, lines]);
  return (
    <section aria-labelledby="req-h" className="flex min-w-0 flex-col rounded-xl border border-line bg-paper shadow-[0_1px_0_rgba(22,33,58,.04)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 id="req-h" className="text-[15px] font-semibold">
          Client request
        </h2>
        <Button variant="ghost" onClick={() => onEditing(!editing)} aria-pressed={editing}>
          {editing ? "Show highlights" : "Edit request"}
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 text-sm">
        <span className="text-mute">Try</span>
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              (onReplace ?? onText)(s.text);
              onEditing(false);
            }}
            className="rounded-full border border-line px-2.5 py-0.5 text-[13px] hover:bg-wash"
          >
            {s.title}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            (onReplace ?? onText)("");
            onEditing(true);
          }}
          className="rounded-full border border-line px-2.5 py-0.5 text-[13px] text-mute hover:bg-wash"
        >
          Paste your own
        </button>
      </div>

      {editing ? (
        <textarea
          autoFocus
          value={text}
          onChange={(e) => onText(e.target.value)}
          aria-label="Paste the client's request here"
          placeholder="Paste the client's message, email or notes here."
          maxLength={6000}
          className="ruled min-h-[320px] w-full flex-1 resize-y rounded-b-xl border-0 focus:outline-none"
        />
      ) : (
        <div className="ruled min-h-[320px] flex-1 rounded-b-xl" data-testid="marked-request">
          {text.trim() === "" ? (
            <span className="text-mute">Nothing pasted yet. Choose “Edit request” or try one of the examples.</span>
          ) : (
            segs.map((s) =>
              s.tone === "none" ? (
                <span key={s.start}>{text.slice(s.start, s.end)}</span>
              ) : (
                <mark
                  key={s.start}
                  className={`m ${s.tone === "ok" ? "m-ok" : "m-warn"} ${activeId && s.ids.includes(activeId) ? "m-on" : ""}`}
                  onMouseEnter={() => onActive(s.ids[0] ?? null)}
                  onMouseLeave={() => onActive(null)}
                >
                  {text.slice(s.start, s.end)}
                </mark>
              ),
            )
          )}
        </div>
      )}
      <footer className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-xs text-mute">
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 rounded-sm bg-ok/20" /> confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 rounded-sm bg-[#f2a900]/35" /> unclear
          </span>
        </span>
        <span className={text.length >= 6000 ? "font-medium text-warn" : ""}>
          {text.length >= 6000 ? "Limit reached: only the first 6,000 characters are used. " : ""}
          {text.length} / 6000
        </span>
      </footer>
    </section>
  );
}
