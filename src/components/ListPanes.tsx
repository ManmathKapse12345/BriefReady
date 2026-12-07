"use client";

import { checklistText, clientMessage, isEdited, type Doc, type DocLine } from "@/core/compile";
import { AutoTextarea, Button, Chip } from "./ui";

type Common = {
  doc: Doc;
  onEdit: (section: keyof Doc, id: string, text: string) => void;
  onReset: (section: keyof Doc, id: string) => void;
  onRemove: (section: keyof Doc, id: string) => void;
  onAdd: (section: keyof Doc) => void;
  onCopy: (text: string, what: string) => void;
};

const STATE_CHIP = { ready: ["ok", "Ready"], unclear: ["warn", "Needs clarifying"], missing: ["bad", "Not stated"] } as const;

export function ChecklistPane({ doc, onEdit, onReset, onRemove, onAdd, onCopy, checked, onCheck }: Common & { checked: Set<string>; onCheck: (id: string) => void }) {
  return (
    <section aria-labelledby="chk-h" className="space-y-3">
      <div>
        <h3 id="chk-h" className="text-[15px] font-semibold">
          Deliverables checklist
        </h3>
        <p className="text-[13px] text-mute">What has to be delivered, built only from the client's own lines. Tick items as you agree them.</p>
      </div>
      <ul className="space-y-2">
        {doc.checklist.map((l) => (
          <li key={l.id} className="flex items-start gap-3 rounded-md border border-line bg-paper px-3 py-2">
            <input
              type="checkbox"
              checked={checked.has(l.id)}
              onChange={() => onCheck(l.id)}
              aria-label={`Done: ${l.text}`}
              className="mt-2 h-4 w-4 shrink-0 accent-[#16213a]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {l.state && <Chip tone={STATE_CHIP[l.state][0]}>{STATE_CHIP[l.state][1]}</Chip>}
                {l.added && <Chip>Added by you</Chip>}
                {isEdited(l) && <Chip>Edited by you</Chip>}
                <span className="ml-auto flex gap-1">
                  {isEdited(l) && (
                    <Button variant="ghost" className="min-h-7 px-2 text-xs" onClick={() => onReset("checklist", l.id)}>
                      Reset
                    </Button>
                  )}
                  <Button variant="ghost" className="min-h-7 px-2 text-xs" onClick={() => onRemove("checklist", l.id)}>
                    Remove
                  </Button>
                </span>
              </div>
              <AutoTextarea value={l.text} onChange={(t) => onEdit("checklist", l.id, t)} label="Checklist item, editable" className={checked.has(l.id) ? "line-through opacity-60" : ""} />
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onAdd("checklist")}>+ Add an item</Button>
        <Button variant="primary" onClick={() => onCopy(checklistText(doc), "the checklist")}>
          Copy checklist
        </Button>
      </div>
    </section>
  );
}

export function QuestionsPane({ doc, onEdit, onReset, onRemove, onAdd, onCopy }: Common) {
  return (
    <section aria-labelledby="q-h" className="space-y-3">
      <div>
        <h3 id="q-h" className="text-[15px] font-semibold">
          Questions for the client
        </h3>
        <p className="text-[13px] text-mute">Most important first. Questions about vague wording quote the client back to them. Nothing is sent from here.</p>
      </div>
      <ol className="space-y-2">
        {doc.questions.map((l: DocLine, i) => (
          <li key={l.id} className="rounded-md border border-line bg-paper px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold tabular-nums">{i + 1}.</span>
              <Chip tone={l.priority === 1 ? "bad" : l.priority === 2 ? "warn" : "neutral"}>{l.label}</Chip>
              {l.added && <Chip>Added by you</Chip>}
              {isEdited(l) && <Chip>Edited by you</Chip>}
              <span className="ml-auto flex gap-1">
                {isEdited(l) && (
                  <Button variant="ghost" className="min-h-7 px-2 text-xs" onClick={() => onReset("questions", l.id)}>
                    Reset
                  </Button>
                )}
                <Button variant="ghost" className="min-h-7 px-2 text-xs" onClick={() => onRemove("questions", l.id)}>
                  Remove
                </Button>
              </span>
            </div>
            <AutoTextarea value={l.text} onChange={(t) => onEdit("questions", l.id, t)} label={`Question ${i + 1}, editable`} mono={false} />
          </li>
        ))}
        {doc.questions.length === 0 && <li className="rounded-md bg-wash px-3 py-2 text-[13px] text-mute">No open questions.</li>}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onAdd("questions")}>+ Add a question</Button>
        <Button variant="primary" onClick={() => onCopy(clientMessage(doc), "the message to the client")}>
          Copy as a message to the client
        </Button>
      </div>
    </section>
  );
}
