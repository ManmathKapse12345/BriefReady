# Real-people test

Testers use https://briefready-chi-opal.vercel.app/test-it, rate each line, and send back the block that starts with `BRIEFREADY TEST v1`.

1. Save each tester's message **unedited** as one file here: `eval/real-people/<first-name-or-T01>.txt`. Chat lines around the block are fine; the script finds the blocks.
2. Run `npx tsx scripts/tally-feedback.ts`. It writes `eval/results/real-people.txt` (MEASURED, with n).
3. Before fixing anything, copy that first output to `eval/results/real-people-first-tally.txt` and never edit it.

Rules:
- A block holds only ratings and notes unless the tester ticked "include the text". Do not add request text yourself.
- If a tester included text that names a person or a business, replace it with `[NAME]` / `[COMPANY]` before committing.
- `EXAMPLE.txt` is made up and ignored by the script. `TESTER_MESSAGE.txt` has no block and is ignored too.
- Fewer than 10 requests: the report says "too few to generalise". Quote it that way.
