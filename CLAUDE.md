# BriefReady

Paste a vague client request, get a draft brief where every line is the client's own words (quoted) or says "To be confirmed". Hackathon entry, Round 3. Read `docs/index.md` first to find the one document a task needs.

## Commands
- Run: `npm run dev` (http://localhost:3000)
- Test: `npm test` (Vitest, unit and server) and `npm run typecheck`
- Browser tests: `npm run build && npm run e2e` (Playwright starts the built app itself). The config defaults to Linux Chrome; on Windows set `CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"` or all 23 fail at launch.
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
- Commits: no Claude attribution lines.
