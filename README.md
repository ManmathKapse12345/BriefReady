# BriefReady

Paste a vague client request. Get a draft brief where every line is the client's own words, quoted, or says "To be confirmed".

Built for CodeElitePune, Round 2 (The Build). Team: Late Smashers.

- Live link: https://briefready-chi-opal.vercel.app/
- Open it, nothing to sign in to. A sample request is already pasted and analysed.
- Source: this repository.

## What a judge can do in two minutes

1. Read the draft brief. Lines are **Confirmed** (concrete, in the client's words), **Unclear** (said, but vague or hedged) or **Missing** (never said). Hover a line to see the exact words light up in the request.
2. Edit any line. Changed lines are tagged "Edited by you", new ones "Added by you". Press **Copy brief** (Markdown) or **Download .md**.
3. Open **Checklist** (tickable deliverables) and **Questions** (most important first; vague wording is quoted back to the client). **Copy as a message to the client** gives text you can paste into an email. Nothing is ever sent from the app.
4. Open **Check the checks** and press **Make the model lie**. Invented deadlines, budgets, page counts and approvers are fed in, and each one is stopped by a named check. The brief is identical before and after.
5. Open **/assurance** to see the measured numbers, computed live in the browser.

## How it works

```
paste -> mask emails/phones -> PROPOSE -> VERIFY (four checks, in code) -> brief
                               rules (always)        G1 quote is word for word in the request
                               + AI model (optional) G2 wording is concrete, not vague or hedged
                                                     G3 numbers and dates were written by the client
                                                     G4 the quote is about the decision it is claimed for
```

- Nine decisions are tracked: what is built, pages, features, content owner, look and feel, deadline, what "done" means, approver, budget and limits.
- A proposer (rules or model) can only *propose* a line with a quote. Plain code decides what survives. A brief line always shows the client's quote, never the proposer's wording.
- A decision with no surviving line is **Missing** and becomes a question.
- If the AI step fails, times out or returns garbage, the app falls back to rules-only and says so on screen.
- **Rules-only mode** runs the same checks entirely in the browser with no network call. **Smart mode** needs a model key on the server (see below) and adds a second proposer. The browser re-runs the four checks on whatever the server returns.
- No database, no accounts, no analytics. Request text is not logged. Emails and phone numbers are replaced by tokens before text goes to a model.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000, rules-only unless you set the env vars below
npm test             # 71 unit and server tests
npm run build && npm run e2e   # 12 browser tests (needs Chrome at /usr/bin/google-chrome or CHROME_PATH)
npm run eval         # measured numbers on the hand-made labelled sets
```

Optional Smart mode: copy `.env.example` to `.env.local`, fill `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` (any OpenAI-compatible chat endpoint). Then `npm run smoke` shows what the model proposed and what the four checks did with it. On Vercel, set the same three variables as Environment Variables. Never commit a key.

`GET /api/health` says whether a model is configured (never the key).

## Layout

```
src/core/      pure TypeScript shared by browser and server: decisions, text matching,
               lexicon, rules proposer, verify (G1-G4), compile, break-it, masks, prompt, parsing
src/server/    model client (OpenAI-compatible), env config, rate limit
src/app/       Next.js pages and the two API routes
src/components/ the screen
src/eval/      labelled requests and the metrics code (also used by /assurance)
tests/ e2e/ eval/   unit and server tests, browser tests, CLI eval and saved first held-out run
```

## What is measured, and what is not

See `/assurance` and `DISCLOSURE.md`. In short: the checks are measured on 43 hand-made requests (the fresh 10 scored 83% on first run, with 3 wrongly Confirmed lines) labelled by the same AI that wrote the rules (SIMULATED). The AI model path is built and tested against a mock server but its accuracy is not measured. Real, human-labelled client requests are still missing.

## Round 3 plan (not built)

1. Answer-back loop: paste the client's reply, open questions resolve, the reply is quoted.
2. Conflict flags: for example "5 pages" said but seven named.
3. Change-request check: a later client message is compared with the saved brief; each new ask is marked already covered, changes a Confirmed line, or new.

Not promised for Round 3: a reliability report on real, human-labelled requests (it needs people outside the team).
