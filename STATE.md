# State (Round 2)

Deadline: Thu 10 Dec 2026 10:00 IST, strict. Submit well before.

## Done and verified (ran in this session)
- Core engine, four checks, break-it, masks, parsing: `npm test` (71 passing)
- Server route with mock model, fallback, rate limit, health: in `tests/server.test.ts`
- Screen, assurance page: `npm run e2e` (12 passing, built app)
- Labelled sets, eval CLI, saved first held-out run: `eval/results/heldout-first-run.txt`

## Frozen
- Rules were widened after the held-out run (on dev misses). `FRESH` was run once and saved; avoid further tuning on it.

## Not done / needs the team leader
- Deploy (needs "deploy ok"), live link
- Model key as Vercel env var (never in chat) and one `npm run smoke` run to see the real model path
- GitHub repo (the sandbox has no valid GitHub login): push the zip contents
- Updated project PDF, submission text, team details, form link (posted in the official group)

## Cut order if time runs out
Polish, extra samples, print styles. Never cut: checks, rules-only mode, deployment, README, disclosure.
