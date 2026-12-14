/**
 * Tallies the testers' result blocks. Save each tester's message unedited as eval/real-people/<name>.txt, then run:
 *   npx tsx scripts/tally-feedback.ts
 * Writes eval/results/real-people.txt.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tallyFeedback } from "@/eval/tally";

const dir = "eval/real-people";
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".txt"))
  .sort()
  .map((name) => ({ name, raw: readFileSync(join(dir, name), "utf8") }));
const report = tallyFeedback(files);
writeFileSync("eval/results/real-people.txt", report);
process.stdout.write(report);
