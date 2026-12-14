# BriefReady

Paste a vague client request, get a draft brief where every line is the client's own words (quoted) or says "To be confirmed". Hackathon entry, Round 3. Read `docs/index.md` first to find the one document a task needs.

## Commands
- Run: `npm run dev` (http://localhost:3000)
- Test: `npm test` (Vitest, unit and server) and `npm run typecheck`
- Browser tests: `npm run build && npm run e2e` (Playwright starts the built app itself). The config defaults to Linux Chrome; on Windows set `CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"` or every browser test fails at launch.
- Eval: `npm run eval` (SIMULATED data, see DISCLOSURE.md)

## Map
- `src/core` is the engine. It is plain TypeScript and runs in the browser and on the server.
- `src/server` and `src/app/api` hold a thin proxy for the optional model (Smart mode).
- `src/components` holds the UI. `src/eval` and `eval/` hold the labelled sets and the runner.

## Rules that are easy to break
- The model only proposes. `verify.ts` (gates G1 to G4) decides what reaches the brief. Never let model text reach the screen except as a quote cut from the client's own text.
- Never log request text on the server. Mask emails and phone numbers before any text leaves the browser (`mask.ts`).
- Every number shown must carry its label: MEASURED, SIMULATED or PLANNED. Never write an accuracy claim on real clients; there is no such data.
- Model settings come from env only (`.env.example` lists names). No key in code, tests use `test-key`.
- One small task at a time. Done means `npm test` and the typecheck ran and the change was tried in the browser.
- Commits: no Claude attribution lines. This wins over the Round 3 rules below.

## Round 3 final-build rules (from Tejas, team leader; prompt pack of 14 Dec 2026)
Product: BriefReady (Round 3 final build). Read WORKLOG.md first in every session; it holds the current phase and what is done.

## Branches and deploys
- The live site auto-deploys from Tejas's `main`. You cannot and must not push to it. Work on branch `r3-final` in the builder's fork (remote `origin`); `upstream` is Tejas's repo.
- A CHECKPOINT (wherever a phase prompt says "checkpoint-merge") means: all gates green, `git fetch upstream && git rebase upstream/main` (resolve conflicts carefully, re-run gates), `git push -u origin r3-final`, then open or update ONE pull request from the fork's r3-final to Tejas's main. Use `gh pr create` if `gh` is logged in; otherwise print the GitHub compare link for the builder to open. The PR body: phase, gate output, before/after table, what is not done. Do NOT merge it yourself and do not ask for Tejas's credentials. Tejas merges it and Vercel deploys.
- Once Tejas confirms a merge, `git fetch upstream && git rebase upstream/main`, wait for the deploy, fetch the live site and confirm the new feature is there. Until he confirms, keep working on the next item on r3-final.
- Gates: `npm run typecheck && npm test && npm run build && npm run e2e && npm run eval`. Eval numbers must not get worse than eval/results/latest-all.txt (0 wrongly Confirmed on the invented-claims tests, null test 5/5, break-it 24/24; the known FRESH-set misses stay disclosed as they are).
- If a push or `gh` command asks for a login you do not have, stop, write it in WORKLOG.md, and tell the builder. Do not look for another way in.

## Honesty (the judges check, and a claim they can disprove costs more than it earns)
- Every number is labelled MEASURED (run by a script on this repo, output saved), SIMULATED (hand-made or AI-made test data, including data written by Claude) or PLANNED. All our current test data is SIMULATED. Never write "independently evaluated", "validated", "users loved it", or any testimonial that did not happen.
- First-run files in eval/results/*first-run*.txt are never edited. When a new test set is run, save the first run before fixing anything, then fix, re-run, and report both numbers. If you tuned the engine on those cases, say so in TESTING.md.
- Smart (AI) mode is OFF on the live site (no model key). Never claim it works there. Never ask for a key in chat; never commit a key; .env.example holds placeholders only.
- Every quote shown to a user must be a word-for-word piece of the client's text. A line with no verifiable quote is a question, never Confirmed.
- No real personal data in the repo: test data is made up or fully anonymised (names, phone numbers, emails replaced).
- No new paid service, account, database or server storage of request text. Nothing is sent to anyone. Do not change Vercel settings, GitHub settings, accounts or payments. Do not submit any form for Tejas.
- Keep new dependencies to a minimum; say why for each.

## Working method (from the Hackathon Master Book: SCORE-FIX-RESCORE and REVIEW BUILD)
For each phase: (1) act as a strict judge and score the 5 rubric lines 0 to 10 with evidence (file, test output, screenshot); a claim without evidence scores as false. (2) Name the 3 weaknesses with the most points to gain and the smallest change for each. (3) Do the pre-approved items in the phase prompt. (4) Run the gates, re-score only the affected lines, and show before and after. If the measured result did not improve, revert it and say so. (5) Update WORKLOG.md, commit with a clear message (no Claude attribution line: the builder's own rule overrides the pack here), and make a checkpoint if green.

## Hours and limits
- Run `TZ=IST-5:30 date` at the start of each work block. Code freeze Wed 16 Dec 2026 14:00 IST; deadline 23:59 IST.
- Commit small and often so a session limit never loses work. If your context was compacted or you are a new session, read WORKLOG.md before anything else.
- End every phase with a PHASE REPORT (what changed, gate output, before and after scores, what is not done, what Tejas must do). The builder sends it to Tejas, who gets it independently reviewed.
