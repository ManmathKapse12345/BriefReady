# WORKLOG (Round 3 final build)

## RULES POINTER
Rules: `CLAUDE.md` ("Round 3 final-build rules"). Branch `r3-final` in the fork (`origin` = ManmathKapse12345/BriefReady), `upstream` = Tejas-Acharya-16/BriefReady. Freeze Wed 16 Dec 2026 14:00 IST, deadline 23:59 IST. Check the time with `TZ=IST-5:30 date`.

## PHASES
| # | Phase | Status |
|---|---|---|
| 0 | Master setup: upstream, baseline gates, CLAUDE.md, WORKLOG, branch | done (Tue 15 Dec 01:50 IST) |
| 1 | First minute | not started |
| 2 | Real-people test (needs PR by Tue 15 Dec 08:00 IST) | items 1-5 built; waiting for PR merge, then testers |
| 3 | WhatsApp paste and wrong-number warning | not started |
| 4 | Reliability (blind set) | not started |
| 5 | Prior art, WHY_DIFFERENT.md | not started |
| 6 | Docs, PDF, freeze | not started |

## LOG (newest first)
### Tue 15 Dec 2026, phase 2
- Built `/test-it` (separate page, so the judge's main path is unchanged; quiet footer link on the main page). Rate each line Right/Wrong with a note, tick "it missed something" per Missing decision, rate questions Useful/Not useful, free note.
- "Copy my test result": block `BRIEFREADY TEST v1` ... `END` (`src/core/feedback.ts`). Ratings and notes only; request text and quotes only if the tester ticks the box, and masked even then.
- `scripts/tally-feedback.ts` + `src/eval/tally.ts` write `eval/results/real-people.txt` (MEASURED, n, "too few to generalise" under 10). EXAMPLE blocks skipped, malformed blocks rejected whole.
- `eval/real-people/`: README, EXAMPLE.txt (made up), TESTER_MESSAGE.txt (6 lines, live link).
- TESTING.md: "Real-people test" section says PLANNED: no results yet.
- Gates: typecheck clean; 107 unit tests (5 new); build; 24 e2e (1 new: phone-size tester path, asserts no request carries the text and no /api/analyze call); eval identical to baseline.
- Not done: first-screen strip link to /test-it (phase 1 builds the strip).

### Tue 15 Dec 2026 01:50 IST, phase 0
- Upstream `main` is fd3ce0a (merge of PR #1, which held the fork's commits 65bcd73..6793782). `r3-final` branches from it.
- Baseline gates, all green:
  - `npm run typecheck`: no errors
  - `npm test`: 102 passed (102); the pack expected 98, the 4 extra are the injection tests added on 14 Dec
  - `npm run build`: compiled
  - `npm run e2e` (CHROME_PATH set to Windows Chrome): 23 passed
  - `npm run eval`: identical to `eval/results/latest-all.txt`
- CLAUDE.md: the pack's rules are appended to the existing file, not replacing it. Two deliberate changes: no `Co-Authored-By: Claude` line (the builder's own rule), and `TZ=IST-5:30` (Git Bash ignores `TZ=Asia/Kolkata`).
- Also done before this pack, on 14 Dec, and merged in PR #1: the security pass (docs/SECURITY.md), the prompt-injection fix (20 of 20 Round 2 attacks stopped), and 45 real Freelancer posts scored against AI-drafted labels (eval/results/real-ai-draft-*.txt).

## PROPOSED, not done

## KNOWN IMPERFECTIONS
- All test data is SIMULATED or AI-labelled. The real Freelancer labels were drafted by an AI and never reviewed by people.
- On real posts, agreement is 66% against those labels, mostly because the app calls budget ranges and unnamed content providers Unclear.
- Instruction detection is pattern-based; a new wording aimed at an AI could still get through.
- The default Next.js 404 page is still in place.
