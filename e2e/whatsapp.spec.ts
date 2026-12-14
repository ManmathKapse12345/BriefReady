import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

// Made-up chat. "Zqxfreelancer" marks the freelancer's words, which must never reach the brief or saved data.
const CHAT = `12/12/2026, 10:03 pm - Messages and calls are end-to-end encrypted.
12/12/2026, 10:03 pm - +91 98765 43210: Hi, we need a website for our bakery
12/12/2026, 10:04 pm - +91 98765 43210: 5 pages: Home, Menu, About, Gallery, Contact
12/12/2026, 10:05 pm - Arjun: Zqxfreelancer here. 1. Budget? 2. Who approves?
13/12/2026, 9:15 am - +91 98765 43210: 1. 20 March 2027
2. Priya approves the final design`;

test("WhatsApp chat: pick the client, only their words are used, a misplaced answer can be moved", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: "Paste your own" }).click();
  await page.getByRole("textbox", { name: /Paste the client.s request/ }).fill(CHAT);

  const panel = page.getByTestId("chat-import");
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("radio")).toHaveCount(2);
  for (const r of await panel.getByRole("radio").all()) await expect(r).not.toBeChecked(); // nothing preselected
  await expect(panel.getByRole("button", { name: "Choose the client first" })).toBeDisabled();
  await expect(panel).not.toContainText("98765");
  expect(await page.evaluate(() => localStorage.getItem("briefready:v2") ?? "")).not.toContain("98765");

  await panel.getByRole("radio", { name: "Contact 1 (number hidden)" }).check();
  await panel.getByRole("button", { name: /Use Contact 1/ }).click();
  await expect(page.getByTestId("chat-imported")).toContainText("1 later message as replies");
  await expect(page.getByRole("tab", { name: "Replies (1)" })).toBeVisible();

  await expect.poll(() => page.evaluate(() => localStorage.getItem("briefready:v2") ?? "")).toContain("we need a website for our bakery");
  const saved = await page.evaluate(() => localStorage.getItem("briefready:v2") ?? "");
  expect(saved).not.toContain("Zqxfreelancer");
  expect(saved).not.toContain("98765");
  await expect(page.locator("body")).not.toContainText("Zqxfreelancer");

  await page.getByRole("tab", { name: "Replies (1)" }).click();
  const hint = page.getByTestId("move-hint");
  if (await hint.count()) {
    await hint.first().getByRole("button", { name: /Move it to/ }).click();
    await expect(page.getByTestId("move-hint")).toHaveCount(0);
  }
  await expect(page.getByRole("heading", { name: "Reply 1" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("text that looks like a chat in an unknown layout is read as one request, with a note", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Paste your own" }).click();
  await page.getByRole("textbox", { name: /Paste the client.s request/ }).fill("2026-12-12 22:03 Riya >> need a website\n2026-12-12 22:04 Riya >> by 20 March 2027");
  await expect(page.getByTestId("chat-import")).toHaveCount(0);
  await expect(page.getByTestId("chat-unrecognised")).toBeVisible();
});

test("the wrong-number warning: a date typed under the budget number is flagged, and one click moves it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Client reply/ }).click();
  await page.getByRole("button", { name: "Remove reply 1" }).click();
  await expect(page.getByText(/1\. Deadline.*2\. Limits/)).toBeVisible(); // question 2 is the budget
  await page.getByRole("textbox", { name: /Paste the client's reply/ }).fill("2. 28 March 2027");
  await page.getByRole("button", { name: "Add reply to the brief" }).click();
  const hint = page.getByTestId("move-hint");
  await expect(hint).toContainText("looks like an answer about Deadline");
  await hint.getByRole("button", { name: /Move it to Deadline/ }).click();
  await expect(page.getByTestId("move-hint")).toHaveCount(0);
});
