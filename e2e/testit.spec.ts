import { expect, test } from "@playwright/test";

// Made-up request with a marker word, so any request text leaving the browser is easy to spot.
const REQUEST = "Hi, need a 5 page website for my zqxbakery. Deadline 20 January. Budget around 15-20k. Mail me at riya@example.com";

test.use({ viewport: { width: 390, height: 844 } });

test("a tester rates a request and copies a result, and the request text never leaves the browser", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const sent: string[] = [];
  page.on("request", (r) => sent.push(`${r.url()} ${r.postData() ?? ""}`));

  await page.goto("/");
  await page.getByRole("link", { name: "Test the app on it" }).click();
  await expect(page.getByRole("heading", { name: "Test it on a real request" })).toBeVisible();

  await page.getByLabel("Client request", { exact: true }).fill(REQUEST);
  const lines = page.getByTestId("rate-line");
  await expect(lines.first()).toBeVisible();
  const n = await lines.count();
  for (let i = 0; i < n; i++) await lines.nth(i).getByRole("button", { name: i === 0 ? "Wrong" : "Right" }).click();
  await lines.first().getByLabel("What is wrong? (optional)").fill("my test note");
  await page.getByRole("checkbox", { name: /Who approves: it missed something/ }).check();
  await page.getByRole("button", { name: "Useful", exact: true }).first().click();
  await expect(page.getByText(`${n} of ${n} lines rated.`)).toBeVisible();

  await page.getByRole("button", { name: "Copy my test result" }).click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip.startsWith("BRIEFREADY TEST v1")).toBe(true);
  expect(clip).toContain("|wrong|my test note");
  expect(clip).toContain("missing|approver|missed|");
  expect(clip).toContain("|useful");
  expect(clip).not.toContain("zqxbakery"); // no text without consent

  await page.getByRole("checkbox", { name: /Include the request text/ }).check();
  const withText = await page.getByLabel("Or select it by hand:").inputValue();
  expect(withText).toContain("zqxbakery");
  expect(withText).not.toContain("riya@example.com"); // masked even with consent

  expect(sent.filter((s) => s.includes("zqxbakery") || s.includes("riya@example.com"))).toEqual([]);
  expect(sent.filter((s) => s.includes("/api/analyze"))).toEqual([]);
});
