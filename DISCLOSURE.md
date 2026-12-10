# Disclosure

## How this was built
- Written with Claude (Anthropic) in a Claude Code session, directed by the team leader. Code, tests, labelled data and documents were produced by the AI and run in that session.
- The 43 labelled requests (25 dev, 8 held-out, 10 fresh) were also written by the AI, including the labels. They are **SIMULATED** data. No set is independent: the same author wrote the rules. The held-out set was seen once and the rules were widened afterwards. The fresh set (10 requests) is the cleanest, and its first run was weaker (83% agreement, 3 wrongly Confirmed lines of 36).
- Numbers on `/assurance` are computed live from the code in the repository (**MEASURED** that the code ran; **SIMULATED** because of the data).

## What is not claimed
- No accuracy figure for Smart mode (the AI model path). It is built and tested against a mock server only.
- No result on real client requests. That is still missing.
- No claim of independent evaluation or third-party review.

## Data handling
- No database, no user accounts, no analytics, no cookies set by the app.
- Rules-only mode never sends your text anywhere.
- Smart mode sends the request to the model provider the deployment is configured with, after replacing emails and phone numbers with tokens. The server does not log request text.
- Nothing is sent to clients or third parties by the app. "Copy" puts text on your clipboard only.

## Third-party code and assets
- Next.js, React, Tailwind CSS, Zod (runtime). Vitest, Playwright, tsx, TypeScript (development).
- Fonts: IBM Plex Sans and IBM Plex Mono via Fontsource (SIL Open Font License).
- Model provider: whichever OpenAI-compatible endpoint the deployer configures. None is hard-coded.

## Secrets
- Model settings come only from environment variables. `.env.example` has placeholders. No key is stored in the repository.
