# BriefReady: build spec (Round 2)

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
- Emails and phones are masked before any text leaves the browser. No database. No request bodies in logs.

## Out of scope in Round 2 (planned for Round 3)
1. Answer-back loop (paste the client's reply, open slots resolve, reply quoted).
2. Conflict flags ("5 pages" but 7 named).
3. Change-request check (a later client message compared with the saved brief). The real-data reliability report is not promised for Round 3.

## Labels used on screen and in docs
MEASURED (ran, output seen), SIMULATED (hand-made data), PLANNED (not built), BUILT.

## Cut order
Polish, extra samples, then print stylesheet. Never cut: VERIFY, rules-only mode, deployment, README, disclosure file.
