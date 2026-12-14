# Disclosure

## How this was built
- Round 3 (the three improvements, saved-in-browser data, tests and documents) was built during the event window, from the Round 2 codebase, with the same AI-assisted process. The Round 1 and Round 2 code is the base; the Round 3 additions are `answers.ts`, `claims.ts`, `conflicts.ts`, `changes.ts`, `thread.ts`, `ThreadPanes.tsx`, `src/eval/round3.ts` and their tests. Git history shows the dates.
- Who did what: the code and documents were written by Claude, directed by the team leader. Team members' contributions are listed in the submission form, not here.
- Written with Claude (Anthropic) in a Claude Code session, directed by the team leader. Code, tests, labelled data and documents were produced by the AI and run in that session.
- The 43 labelled requests (25 dev, 8 held-out, 10 fresh) were also written by the AI, including the labels. They are **SIMULATED** data. No set is independent: the same author wrote the rules. The held-out set was seen once and the rules were widened afterwards. The fresh set (10 requests) is the cleanest, and its first run was weaker (83% agreement, 3 wrongly Confirmed lines of 36).
- Numbers on `/assurance` are computed live from the code in the repository (**MEASURED** that the code ran; **SIMULATED** because of the data).

## What is not claimed
- No accuracy figure for Smart mode (the AI model path). It is built and tested against a mock server only.
- No result on real client requests, and no testing by anyone outside the team. That is still missing.
- The Round 3 scripted tests were written by the same AI that wrote the engine, and the engine was fixed against them after their first run, so they are not an independent measure (`eval/results/round3-first-run.txt` has the first run).
- Smart mode is not running on the live site (no model key is set there), so the live app is rules-only.
- No claim of independent evaluation or third-party review.

## Data handling
- No database, no user accounts, no analytics, no cookies set by the app. The server stores nothing.
- The browser keeps your request, replies, edits and the frozen brief in `localStorage` on your own device so a refresh does not lose them. It is never sent anywhere. **Clear saved data** (top right) removes it.
- Rules-only mode never sends your text anywhere.
- Smart mode sends the request to the model provider the deployment is configured with, after replacing emails and phone numbers with tokens. The server does not log request text.
- Nothing is sent to clients or third parties by the app. "Copy" puts text on your clipboard only.

## Third-party code and assets
- Next.js, React, Tailwind CSS, Zod (runtime). Vitest, Playwright, tsx, TypeScript (development).
- Fonts: IBM Plex Sans and IBM Plex Mono via Fontsource (SIL Open Font License).
- Model provider: whichever OpenAI-compatible endpoint the deployer configures. None is hard-coded.

## Secrets
- Model settings come only from environment variables. `.env.example` has placeholders. No key is stored in the repository.

## Checks added in the fork (14 Dec 2026)
- This fork (ManmathKapse12345/BriefReady) added project notes for AI-assisted work (`CLAUDE.md`, `docs/index.md`, `docs/DESIGN.md`) and a security pass (`docs/SECURITY.md`). No app code changed in that step.
- Tools used for those checks, in Claude Code: the ship-check skill (security pass and AI-look check), a skeptic-judge agent (hostile judge questions), gitleaks (secret scan), npm audit, and the built-in browser at 390 px. Plugins installed on the machine: superpowers, frontend-design, context7, playwright, security-guidance, hallmark, impeccable, diagram-design, ponytail.
- The checklists come from the team's Hackathon Master Book (section 9.15) and playbook.
