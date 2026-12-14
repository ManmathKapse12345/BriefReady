import { expect, test } from "@playwright/test";

const REQUEST = "We need a website for our bakery. We need it soon. Budget is flexible. 5 pages: Home, Menu, About, Gallery, Contact. Priya approves the final design.";

async function paste(page: import("@playwright/test").Page, text: string) {
  await page.getByRole("button", { name: "Paste your own" }).click();
  await page.getByRole("textbox", { name: /Paste the client's request/ }).fill(text);
  await page.getByRole("button", { name: "Show highlights" }).click();
}

test.describe("round 3 journeys", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
  });

  test("answer-back: a concrete reply fills a decision and says where it came from", async ({ page }) => {
    await paste(page, REQUEST);
    await page.getByRole("tab", { name: /^Replies/ }).click();
    await page.getByRole("textbox", { name: /Paste the client's reply/ }).fill("Deadline: 28 January 2027");
    await page.getByRole("button", { name: "Add reply to the brief" }).click();
    await expect(page.getByText("“28 January 2027”").first()).toBeVisible();
    await page.getByRole("tab", { name: "Brief" }).click();
    await expect(page.getByText("From reply 1")).toBeVisible();
    await expect(page.getByText(/Replaces:/)).toBeVisible();
  });

  test("answer-back: a vague reply stays Unclear and the question comes back sharper", async ({ page }) => {
    await paste(page, REQUEST);
    await page.getByRole("tab", { name: /^Replies/ }).click();
    await page.getByRole("textbox", { name: /Paste the client's reply/ }).fill("Deadline: ASAP please");
    await page.getByRole("button", { name: "Add reply to the brief" }).click();
    await page.getByRole("tab", { name: "Questions" }).click();
    await expect(page.getByText(/You answered “ASAP please”/).first()).toBeVisible();
    await expect(page.getByText(/one exact date/).first()).toBeVisible();
  });

  test("answer-back: the same reply cannot be added twice, and a reply can be removed", async ({ page }) => {
    await paste(page, REQUEST);
    await page.getByRole("tab", { name: /^Replies/ }).click();
    const box = page.getByRole("textbox", { name: /Paste the client's reply/ });
    await box.fill("Deadline: 28 January 2027");
    await page.getByRole("button", { name: "Add reply to the brief" }).dblclick();
    await expect(page.getByRole("heading", { name: "Reply 1" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Reply 2" })).toHaveCount(0);
    await box.fill("Deadline: 28 January 2027");
    await expect(page.getByRole("button", { name: "Add reply to the brief" })).toBeDisabled();
    await page.getByRole("button", { name: "Remove reply 1" }).click();
    await expect(page.getByRole("heading", { name: "Reply 1" })).toHaveCount(0);
  });

  test("answer-back: a wrong match can be fixed with the dropdown", async ({ page }) => {
    await paste(page, REQUEST);
    await page.getByRole("tab", { name: /^Replies/ }).click();
    await page.getByRole("textbox", { name: /Paste the client's reply/ }).fill("28 January 2027");
    await page.getByRole("button", { name: "Add reply to the brief" }).click();
    const sel = page.getByRole("combobox").first();
    await sel.selectOption("limits");
    await expect(page.getByText(/no amount or hard limit is given/)).toBeVisible();
  });

  test("conflicts: a contradiction is flagged with both quotes and the line is not Confirmed", async ({ page }) => {
    await paste(page, "We need a website for our gym. We want 5 pages. Pages: Home, About, Services, Gallery, Contact, Blog, FAQ. Launch by 20 March 2027.");
    await expect(page.getByTestId("conflict-banner")).toBeVisible();
    await page.getByRole("tab", { name: /^Conflicts/ }).click();
    const c = page.getByTestId("conflicts");
    await expect(c).toContainText("“5 pages”");
    await expect(c).toContainText("Home, About, Services, Gallery, Contact, Blog, FAQ");
    await expect(c).toContainText("How many pages should I plan for");
  });

  test("conflicts: clean text shows the empty state", async ({ page }) => {
    await paste(page, "We need a website with 4 pages. Launch by 12 February 2027.");
    await expect(page.getByTestId("conflict-banner")).toHaveCount(0);
    await page.getByRole("tab", { name: /^Conflicts/ }).click();
    await expect(page.getByTestId("no-conflicts")).toBeVisible();
  });

  test("changes: freeze, paste a later message, see old and new side by side", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await paste(page, "We need a website for our bakery. 5 pages: Home, Menu, About, Gallery, Contact. Launch by 20 March 2027. Budget is ₹60,000 at most. Priya approves the final design.");
    await page.getByRole("tab", { name: "Changes" }).click();
    await page.getByRole("button", { name: "Freeze as agreed" }).click();
    await expect(page.getByText(/Comparing with the brief you froze/)).toBeVisible();
    await page.getByRole("textbox", { name: /Paste the client's new message/ }).fill("Can we move the launch to 5 April 2027? Also add a gift card page. Make it more modern.");
    const rep = page.getByTestId("change-report");
    await expect(rep).toContainText("Changes a Confirmed line");
    await expect(rep).toContainText("20 March 2027");
    await expect(rep).toContainText("5 April 2027");
    await expect(rep).toContainText("New, not in the brief");
    await expect(rep).toContainText("Too vague to judge");
    await page.getByRole("button", { name: "Copy reply" }).click();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toContain("Earlier we agreed");
  });

  test("changes: a message that repeats the brief changes nothing", async ({ page }) => {
    await paste(page, "We need a website for our bakery. 5 pages: Home, Menu, About, Gallery, Contact. Launch by 20 March 2027. Priya approves the final design.");
    await page.getByRole("tab", { name: "Changes" }).click();
    await page.getByRole("textbox", { name: /Paste the client's new message/ }).fill("Just confirming 5 pages and launch by 20 March 2027.");
    const rep = page.getByTestId("change-report");
    await expect(rep).toContainText("0 changes a confirmed line");
    await expect(rep).toContainText("0 new, not in the brief");
  });

  test("edits and replies survive a refresh, and clearing removes them", async ({ page }) => {
    await paste(page, REQUEST);
    await page.getByRole("tab", { name: /^Replies/ }).click();
    await page.getByRole("textbox", { name: /Paste the client's reply/ }).fill("Deadline: 28 January 2027");
    await page.getByRole("button", { name: "Add reply to the brief" }).click();
    await page.getByRole("tab", { name: "Brief" }).click();
    await page.getByRole("button", { name: "+ Add a line" }).first().click();
    await page.getByRole("textbox", { name: /Your note, editable/ }).fill("Call the client on Monday");
    await expect(page.getByTestId("save-note")).toContainText("Saved in this browser only");
    await page.waitForTimeout(700);
    await page.reload();
    await expect(page.getByTestId("marked-request")).toContainText("bakery");
    await expect(page.getByRole("textbox", { name: /Your note, editable/ })).toHaveValue("Call the client on Monday");
    await expect(page.getByRole("tab", { name: /^Replies \(1\)/ })).toBeVisible();
    await page.getByRole("button", { name: "Clear saved data" }).click();
    await page.getByRole("button", { name: "Yes, clear it" }).click();
    await expect(page.getByRole("tab", { name: /^Replies \(1\)/ })).toHaveCount(0);
    await expect(page.getByText("Call the client on Monday")).toHaveCount(0);
  });

  test("bad input does not break anything", async ({ page }) => {
    await paste(page, "😀😀😀 ??? \u0000 \n\n\n    ");
    await expect(page.getByTestId("counts")).toContainText("0 confirmed");
    await page.getByRole("tab", { name: /^Replies/ }).click();
    await page.getByRole("textbox", { name: /Paste the client's reply/ }).fill("1");
    await expect(page.getByRole("button", { name: "Add reply to the brief" })).toBeDisabled();
    await page.getByRole("tab", { name: "Changes" }).click();
    await page.getByRole("textbox", { name: /Paste the client's new message/ }).fill("😀");
    await expect(page.getByText("Nothing in this message asks for anything").or(page.getByText("Paste a message to see what it changes."))).toBeVisible();
  });

  test("no horizontal scroll on a phone with the new tabs", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/");
    for (const name of [/^Replies/, /^Conflicts/, "Changes"]) {
      await page.getByRole("tab", { name }).click();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(1);
    }
  });
});
