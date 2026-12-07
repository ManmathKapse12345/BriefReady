"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { analyze } from "@/core/analyze";
import { docToMarkdown, toDoc, type Doc, type DocLine } from "@/core/compile";
import { ProposalSchema, type Proposal } from "@/core/schema";
import { SAMPLES } from "@/core/samples";
import { BreakItPane } from "./BreakItPane";
import { BriefPane } from "./BriefPane";
import { ChecklistPane, QuestionsPane } from "./ListPanes";
import { RequestPane } from "./RequestPane";
import { Button, Chip, useCopy } from "./ui";

type Mode = "smart" | "rules";
type Smart =
  | { status: "idle" }
  | { status: "running" }
  | { status: "done"; model: string; proposed: number; kept: number; dropped: number; masked: number; ms: number }
  | { status: "fallback"; reason: string };

type Tab = "brief" | "checklist" | "questions" | "check";
type Section = keyof Doc;

const TABS: { id: Tab; label: string }[] = [
  { id: "brief", label: "Brief" },
  { id: "checklist", label: "Checklist" },
  { id: "questions", label: "Questions" },
  { id: "check", label: "Check the checks" },
];

const REASONS: Record<string, string> = {
  "not-configured": "No AI key is set on this deployment.",
  "llm-failed": "The AI service did not answer.",
  network: "The server could not be reached.",
  limit: "Too many AI requests this hour.",
};

export function Workbench() {
  const [text, setText] = useState(SAMPLES[0]!.text);
  const [editing, setEditing] = useState(false);
  const [extras, setExtras] = useState<Proposal[]>([]);
  const [smart, setSmart] = useState<Smart>({ status: "idle" });
  const [llmReady, setLlmReady] = useState<boolean | null>(null);
  const [mode, setMode] = useState<Mode>("rules");
  const [tab, setTab] = useState<Tab>("brief");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<Record<string, DocLine[]>>({});
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const { copy, note } = useCopy();

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: { llm?: { configured?: boolean } }) => {
        const ok = Boolean(h.llm?.configured);
        setLlmReady(ok);
        if (ok) setMode("smart");
      })
      .catch(() => setLlmReady(false));
  }, []);

  const changeText = useCallback((t: string) => {
    setText(t);
    setExtras([]);
    setSmart({ status: "idle" });
  }, []);

  const deferred = useDeferredValue(text);
  const analysis = useMemo(() => analyze(deferred, extras), [deferred, extras]);

  const doc = useMemo<Doc>(() => {
    const base = toDoc(analysis.brief);
    const out = {} as Doc;
    for (const key of Object.keys(base) as Section[]) {
      const kept = base[key].filter((l) => !removed.has(l.id)).map((l) => ({ ...l, text: edits[l.id] ?? l.text }));
      out[key] = [...kept, ...(added[key] ?? []).filter((l) => !removed.has(l.id)).map((l) => ({ ...l, text: edits[l.id] ?? l.text }))];
    }
    return out;
  }, [analysis, edits, removed, added]);

  const onEdit = (_s: Section, id: string, t: string) => setEdits((e) => ({ ...e, [id]: t }));
  const onReset = (_s: Section, id: string) =>
    setEdits((e) => {
      const { [id]: _drop, ...rest } = e;
      return rest;
    });
  const onRemove = (_s: Section, id: string) => setRemoved((r) => new Set(r).add(id));
  const onAdd = (s: Section) =>
    setAdded((a) => {
      const n = (a[s]?.length ?? 0) + 1;
      const line: DocLine = { id: `add-${s}-${n}`, label: s === "questions" ? "Your question" : "Your note", text: "", original: "", added: true };
      return { ...a, [s]: [...(a[s] ?? []), line] };
    });

  async function runSmart() {
    setSmart({ status: "running" });
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      if (res.status === 429) return setSmart({ status: "fallback", reason: "limit" });
      const data = (await res.json()) as { mode?: string; reason?: string; proposals?: unknown[]; meta?: { model: string; masked: number; ms: number }; digest?: { proposed: number; confirmed: number; unclear: number; dropped: number } };
      if (data.mode !== "smart") return setSmart({ status: "fallback", reason: data.reason ?? "llm-failed" });
      const proposals = (data.proposals ?? []).flatMap((p) => {
        const r = ProposalSchema.safeParse(p);
        return r.success ? [{ ...r.data, source: "llm" as const }] : [];
      });
      setExtras(proposals);
      const a = analyze(text, proposals);
      const mine = a.verdicts.filter((v) => v.proposal.source === "llm");
      setSmart({
        status: "done",
        model: data.meta?.model ?? "model",
        proposed: mine.length,
        kept: mine.filter((v) => v.outcome !== "dropped").length,
        dropped: mine.filter((v) => v.outcome === "dropped").length,
        masked: data.meta?.masked ?? 0,
        ms: data.meta?.ms ?? 0,
      });
    } catch {
      setSmart({ status: "fallback", reason: "network" });
    }
  }

  const c = analysis.brief.counts;
  const canSmart = mode === "smart" && llmReady === true && text.trim().length >= 10;

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-16 pt-5 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
            <rect x="1.5" y="1.5" width="23" height="23" rx="6" fill="#16213a" />
            <path d="M7.5 13.5l3.6 3.6 7.4-8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-[17px] font-semibold tracking-tight">BriefReady</span>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <fieldset className="flex rounded-md border border-line bg-paper p-0.5" aria-label="Analysis mode">
            <legend className="sr-only">Analysis mode</legend>
            <button
              type="button"
              onClick={() => setMode("smart")}
              disabled={llmReady !== true}
              aria-pressed={mode === "smart"}
              title={llmReady === true ? "Rules plus an AI model, every line still checked in code" : "No AI key is set on this deployment"}
              className={`rounded px-2.5 py-1 text-[13px] ${mode === "smart" ? "bg-ink text-white" : "text-mute"} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Smart
            </button>
            <button
              type="button"
              onClick={() => setMode("rules")}
              aria-pressed={mode === "rules"}
              className={`rounded px-2.5 py-1 text-[13px] ${mode === "rules" ? "bg-ink text-white" : "text-mute"}`}
            >
              Rules only
            </button>
          </fieldset>
          <Link href="/assurance" className="font-medium text-accent underline-offset-4 hover:underline">
            Assurance
          </Link>
        </nav>
      </header>

      <div className="mt-5 max-w-[68ch]">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[34px]">A vague request goes in. A brief you can check comes out.</h1>
        <p className="mt-2 text-mute">
          Every line in the brief is the client's own words, quoted. Whatever is vague stays marked as unclear, and whatever was never said becomes a question. {mode === "rules" ? "Rules-only mode runs entirely in your browser." : "Smart mode adds an AI model, but code still checks every line."}
        </p>
      </div>

      <ol className="mt-5 grid gap-px overflow-hidden rounded-lg border border-line bg-line text-[13px] sm:grid-cols-4" aria-label="How a line gets into the brief">
        {[
          ["Paste", "Emails and phone numbers are hidden before anything leaves your browser."],
          ["Propose", "Rules find lines. In Smart mode an AI model proposes more."],
          ["Check", "Four checks in code decide what stays. The model never decides."],
          ["Brief", "Confirmed, Unclear, Missing, a checklist and questions. Edit it, copy it."],
        ].map(([t, d]) => (
          <li key={t} className="bg-paper px-3 py-2.5">
            <span className="font-semibold">{t}</span>
            <span className="mt-0.5 block text-mute">{d}</span>
          </li>
        ))}
      </ol>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-3 lg:sticky lg:top-4">
          <RequestPane text={text} onText={changeText} lines={analysis.brief.lines} activeId={activeId} onActive={setActiveId} editing={editing} onEditing={setEditing} />
          <div className="flex flex-wrap items-center gap-3">
            {mode === "smart" ? (
              <Button variant="primary" disabled={!canSmart || smart.status === "running"} onClick={runSmart}>
                {smart.status === "running" ? "Asking the model…" : "Analyse with AI and rules"}
              </Button>
            ) : (
              <span className="text-[13px] text-mute">Updates as you type. Nothing leaves your browser.</span>
            )}
            <SmartStatus smart={smart} />
          </div>
        </div>

        <section aria-label="Draft brief" className="min-w-0 rounded-xl border border-line bg-paper shadow-[0_1px_0_rgba(22,33,58,.04)]">
          <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <h2 className="text-[15px] font-semibold">Draft brief</h2>
            <span className="flex flex-wrap gap-1.5" data-testid="counts">
              <Chip tone="ok">{c.confirmed} confirmed</Chip>
              <Chip tone="warn">{c.unclear} unclear</Chip>
              <Chip tone="bad">{c.missing} missing</Chip>
              <Chip>{c.questions} questions</Chip>
            </span>
          </header>
          <div role="tablist" aria-label="Brief sections" className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="panel"
                onClick={() => setTab(t.id)}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm ${tab === t.id ? "border-ink font-semibold" : "border-transparent text-mute hover:text-ink"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="p-4">
            {tab === "brief" && (
              <div className="space-y-4">
                <BriefPane doc={doc} activeId={activeId} onActive={setActiveId} onEdit={onEdit} onReset={onReset} onRemove={onRemove} onAdd={onAdd} />
                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <Button variant="primary" onClick={() => copy(docToMarkdown(doc, text), "the brief")}>
                    Copy brief
                  </Button>
                  <Button
                    onClick={() => {
                      const blob = new Blob([docToMarkdown(doc, text)], { type: "text/markdown" });
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(blob);
                      a.download = "draft-brief.md";
                      a.click();
                      URL.revokeObjectURL(a.href);
                    }}
                  >
                    Download .md
                  </Button>
                </div>
              </div>
            )}
            {tab === "checklist" && (
              <ChecklistPane
                doc={doc}
                onEdit={onEdit}
                onReset={onReset}
                onRemove={onRemove}
                onAdd={onAdd}
                onCopy={copy}
                checked={checked}
                onCheck={(id) =>
                  setChecked((s) => {
                    const n = new Set(s);
                    if (!n.delete(id)) n.add(id);
                    return n;
                  })
                }
              />
            )}
            {tab === "questions" && <QuestionsPane doc={doc} onEdit={onEdit} onReset={onReset} onRemove={onRemove} onAdd={onAdd} onCopy={copy} />}
            {tab === "check" && <BreakItPane text={text} />}
          </div>
        </section>
      </div>

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center">
        {note && <div className="drop-in pointer-events-auto rounded-md bg-ink px-4 py-2 text-sm text-white shadow-lg">{note}</div>}
      </div>
    </div>
  );
}

function SmartStatus({ smart }: { smart: Smart }) {
  if (smart.status === "done")
    return (
      <p className="text-[13px] text-mute" role="status">
        {smart.model} proposed {smart.proposed} lines. {smart.kept} passed the checks, {smart.dropped} were dropped.
        {smart.masked > 0 ? ` ${smart.masked} email or phone number was hidden from it.` : ""}
      </p>
    );
  if (smart.status === "fallback")
    return (
      <p className="text-[13px] text-warn" role="status">
        {REASONS[smart.reason] ?? "The AI step was not available."} Showing the rules-only result instead.
      </p>
    );
  return null;
}
