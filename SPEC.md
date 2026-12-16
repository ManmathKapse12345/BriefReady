# BriefReady: build spec (Rounds 2 and 3)

Pitch line: paste a vague project request, get a draft brief where every line is the client's own words (quoted) or says "To be confirmed".

## Judge's path (must work with no help)
1. Open the link. A sample request is already pasted and already analysed in the browser.
2. Read the draft brief: Confirmed / Unclear / Missing per decision, each line with its quote.
3. Edit any line. Edited lines are tagged "Added by you". Copy the brief, the checklist, the client message.
4. Click "Make the model lie": six invented claims go in, none reach the brief, the log shows the gate that stopped each.
5. Open /assurance: run the checks live in the browser and see MEASURED numbers.

## Core rules (plain code, no model decides a verdict)
- Nine decisions: deliverable, pages, features, content, look, deadline, done, approver, limits.
- Proposers: RULES (lexicon + patterns, no model) and optional LLM (JSON output). Both only PROPOSE.
- VERIFY (code):
  - G1 the quote is a contiguous, word-aligned piece of the request, else DROPPED.
  - G2 a vague word in the quote means never Confirmed, else UNCLEAR.
  - G3 numbers and dates in the claim appear in the quote, else UNCLEAR (claim removed).
  - G4 the quote is about the decision it is claimed for (applies to model output), else DROPPED.
- A brief line shows the quote, never the model's paraphrase. Missing = a decision with no kept line.
- Fail-closed: LLM down, slow, or malformed output means rules-only, said on screen. Nothing is invented.
- Emails and phones are masked on our server before any text goes to a model. Rules-only mode sends nothing. No database. No request bodies in logs. The browser keeps your work in localStorage only.

## Round 3 (built)
1. Answer-back loop: paste the client's reply; each answer is matched to its question (number, label, or typed), checked by the same four gates, and either confirms the line with the reply quote or keeps it Unclear and sharpens the question. A Confirmed line is never silently replaced.
2. Conflict flags: two hard claims on the same point (dates, amounts, page count vs named pages, approvers with the same scope, platforms, counts) are shown side by side; the line is not Confirmed; one question is added. Soft wording (milestones, ranges, "up to", recurring costs) never conflicts.
3. Change-request check: freeze the agreed brief, paste a later message; each ask is covered, changes a Confirmed line (old and new quote), new, or vague. Repeating the brief changes nothing.
4. Hardening: edits, replies and the frozen brief survive a refresh (browser only, Clear saved data), duplicate and double actions are blocked, bad input shows empty states, phone width is clean.

## Still out of scope
Real-client reliability report, Smart mode accuracy, languages other than English and Roman-script Hinglish, sharing between devices. See ROADMAP.md.

## Labels used on screen and in docs
MEASURED (ran, output seen), SIMULATED (hand-made data), PLANNED (not built), BUILT.

## Cut order
Polish, extra samples, then print stylesheet. Never cut: VERIFY, rules-only mode, deployment, README, disclosure file.
