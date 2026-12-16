// Sharp close-ups of the three Round 3 features for the PDF, taken from the running app (3x pixels).
// Run: BASE_URL=https://briefready-chi-opal.vercel.app node scripts/deck-shots.mjs   (set CHROME_PATH on Windows)
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1360, height: 2400 }, deviceScaleFactor: 3 });
const PAD = 6;

// Everything from the top of the first text's card to the bottom of the last text's card.
async function shot(button, first, last, file) {
  await page.goto(process.env.BASE_URL ?? "http://localhost:3000", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: button }).click();
  const card = (text) => page.getByText(text, { exact: false }).last().locator("xpath=ancestor::*[contains(@class,'border') and contains(@class,'rounded')][1]");
  await card(last).waitFor();
  await page.waitForTimeout(400);
  const a = await card(first).boundingBox();
  const b = await card(last).boundingBox();
  const clip = { x: a.x - PAD, y: a.y - PAD, width: a.width + 2 * PAD, height: b.y + b.height - a.y + 2 * PAD };
  await page.screenshot({ path: `docs/screens/${file}`, clip, type: "jpeg", quality: 88 });
  console.log(file, Math.round(clip.width), "x", Math.round(clip.height));
}

await shot(/Client reply/, "whatever is reasonable”", "whatever is reasonable”", "deck-reply.jpg");
await shot(/Contradictions/, "Which date is the real deadline", "Which amount is the budget", "deck-conflict.jpg");
await shot(/Change check/, "two different deadline dates", "Changes what was agreed on pages", "deck-change.jpg");
await browser.close();
