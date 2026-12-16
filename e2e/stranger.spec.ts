import { type Page } from "@playwright/test";
import { expect, test } from "./helpers";

// A stranger on first load, using only what is visible (roles and text, no test ids). Clicks are counted and printed.
for (const viewport of [{ width: 390, height: 844 }, { width: 1360, height: 800 }]) {
  test.describe(`stranger at ${viewport.width}px`, () => {
    test.use({ viewport });

    async function fresh(page: Page) {
      await page.goto("/");
      await page.evaluate(() => window.localStorage.clear());
      await page.reload();
    }

    test("reaches each of the three improvements within 3 clicks", async ({ page }) => {
      const clicks: Record<string, number> = {};

      await fresh(page);
      await expect(page.getByRole("button", { name: /Client reply/ })).toBeInViewport();
      await page.getByRole("button", { name: /Client reply/ }).click();
      clicks.replies = 1;
      await expect(page.getByRole("tab", { name: /^Replies/ })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("heading", { name: "Reply 1" })).toBeVisible();
      await expect(page.getByText("“28 March 2027”")).toBeVisible();

      await fresh(page);
      await page.getByRole("button", { name: /Contradictions/ }).click();
      clicks.conflicts = 1;
      await expect(page.getByRole("tab", { name: /^Conflicts \(2\)/ })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByText("two different deadline dates")).toBeVisible();

      await fresh(page);
      await page.getByRole("button", { name: /Change check/ }).click();
      clicks.changes = 1;
      await expect(page.getByRole("tab", { name: "Changes" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByText("2 changes a confirmed line")).toBeVisible();
      await expect(page.getByText("1 new, not in the brief")).toBeVisible();

      for (const n of Object.values(clicks)) expect(n).toBeLessThanOrEqual(3);
      console.log(`MEASURED clicks from first load at ${viewport.width}px: ${JSON.stringify(clicks)}`);
    });

    test("the open tab stays in view and the page does not jump on load", async ({ page }) => {
      await fresh(page);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await page.getByRole("button", { name: /Contradictions/ }).click();
      await expect(page.getByRole("tab", { name: /^Conflicts/ })).toBeInViewport();
    });
  });
}
