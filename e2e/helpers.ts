import { test as base, type BrowserContext, type Page } from "@playwright/test";

/**
 * Chrome runs as before. Firefox and WebKit start the page more slowly than a script clicks, and a click before
 * the page is interactive is lost, so there every load waits until the page has settled.
 */
export const test = base.extend({
  page: async ({ page, browserName }, use) => {
    if (browserName !== "chromium") {
      const goto = page.goto.bind(page);
      const reload = page.reload.bind(page);
      page.goto = (url, o) => goto(url, { waitUntil: "networkidle", ...o });
      page.reload = (o) => reload({ waitUntil: "networkidle", ...o });
    }
    await use(page);
  },
});
export { expect } from "@playwright/test";

/** Only Chrome lets a test read the real clipboard. Elsewhere, record what the app asks the browser to copy. */
export async function allowClipboard(context: BrowserContext) {
  if (context.browser()?.browserType().name() === "chromium") return context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const record = () => {
    if (!("Clipboard" in window)) return; // about:blank has none
    let copied = "";
    Clipboard.prototype.writeText = async (t: string) => { copied = t; };
    Clipboard.prototype.readText = async () => copied;
  };
  await context.addInitScript(record);
  for (const page of context.pages()) await page.evaluate(record); // a page that is already open
}

export const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
