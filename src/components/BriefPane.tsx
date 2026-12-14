"use client";

import { isEdited, type Doc, type DocLine } from "@/core/compile";
import { Button, AutoTextarea, Chip, GateList } from "./ui";

export type Section = "confirmed" | "unclear" | "missing";

const META: Record<Section, { title: string; blurb: string; bar: string; chip: "ok" | "warn" | "bad" }> = {
  confirmed: { title: "Confirmed", blurb: "In the client's own words, and concrete.", bar: "border-l-ok", chip: "ok" },
  unclear: { title: "Unclear", blurb: "The client said something, but it cannot be built from yet.", bar: "border-l-[#d98d00]", chip: "warn" },
  missing: { title: "Missing", blurb: "Nothing in the request. Decide with the client.", bar: "border-l-bad", chip: "bad" },
};

type Props = {
  doc: Doc;
  activeId: string | null;
  onActive: (id: string | null) => void;
  onEdit: (section: keyof Doc, id: string, text: string) => void;
  onReset: (section: keyof Doc, id: string) => void;
  onRemove: (section: keyof Doc, id: string) => void;
  onAdd: (section: keyof Doc) => void;
};

export function BriefPane({ doc, activeId, onActive, onEdit, onReset, onRemove, onAdd }: Props) {
  return (
    <div className="space-y-5">
      {(Object.keys(META) as Section[]).map((s) => {
        const m = META[s];
        const lines = doc[s];
        return (
          <section key={s} aria-labelledby={`h-${s}`}>
            <div className="mb-1.5 flex flex-wrap items-baseline gap-x-3">
              <h3 id={`h-${s}`} className="text-[15px] font-semibold">
                {m.title} <Chip tone={m.chip}>{lines.length}</Chip>
              </h3>
              <p className="text-[13px] text-mute">{m.blurb}</p>
            </div>
            <ul className="space-y-2">
              {lines.map((l) => (
                <Row
                  key={l.id}
                  line={l}
                  barClass={m.bar}
                  active={activeId === l.id}
                  onActive={onActive}
                  onEdit={(t) => onEdit(s, l.id, t)}
                  onReset={() => onReset(s, l.id)}
                  onRemove={() => onRemove(s, l.id)}
                />
              ))}
              {lines.length === 0 && <li className="rounded-md bg-wash px-3 py-2 text-[13px] text-mute">Nothing here.</li>}
            </ul>
            <Button variant="ghost" className="mt-1 -ml-2 min-h-8 text-[13px]" onClick={() => onAdd(s)}>
              + Add a line
            </Button>
          </section>
        );
      })}
    </div>
  );
}

function Row({
  line,
  barClass,
  active,
  onActive,
  onEdit,
  onReset,
  onRemove,
}: {
  line: DocLine;
  barClass: string;
  active: boolean;
  onActive: (id: string | null) => void;
  onEdit: (t: string) => void;
  onReset: () => void;
  onRemove: () => void;
}) {
  return (
    <li
      onMouseEnter={() => onActive(line.id)}
      onMouseLeave={() => onActive(null)}
      className={`rounded-md border border-line border-l-4 bg-paper px-3 py-2 transition-shadow ${barClass} ${active ? "shadow-[0_0_0_2px_var(--color-ink)]" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[13px] font-semibold">{line.label}</span>
        {line.added && <Chip tone="neutral">Added by you</Chip>}
        {isEdited(line) && <Chip tone="neutral">Edited by you</Chip>}
        {line.doc ? <Chip tone="neutral" title="This line comes from the client's reply, not the first request">From reply {line.doc}</Chip> : null}
        {line.source === "llm" && <Chip tone="neutral" title="Found by the AI, kept only because it passed the same checks">AI-found</Chip>}
        <span className="ml-auto flex gap-1">
          {isEdited(line) && (
            <Button variant="ghost" className="min-h-7 px-2 text-xs" onClick={onReset}>
              Reset
            </Button>
          )}
          <Button variant="ghost" className="min-h-7 px-2 text-xs" onClick={onRemove} aria-label={`Remove line: ${line.label}`}>
            Remove
          </Button>
        </span>
      </div>
      <AutoTextarea
        value={line.text}
        onChange={onEdit}
        label={`${line.label}, editable`}
        onFocus={() => onActive(line.id)}
        onBlur={() => onActive(null)}
      />
      {line.earlier && line.earlier.length > 0 && (
        <p className="px-1.5 text-[13px] text-mute">
          Replaces: {line.earlier.map((e) => `“${e.quote}”`).join(", ")}
        </p>
      )}
      {line.reason && line.gates && (
        <details className="mt-0.5 px-1.5 text-[13px]">
          <summary className="cursor-pointer text-mute hover:text-ink">{line.reason}</summary>
          <GateList gates={line.gates} />
        </details>
      )}
    </li>
  );
}
