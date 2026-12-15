import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3100);
// E2E_BROWSER=firefox or webkit, after `npx playwright install firefox webkit`. Default: the installed Chrome.
const browserName = (process.env.E2E_BROWSER ?? "chromium") as "chromium" | "firefox" | "webkit";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: process.env.BASE_URL ?? `http://localhost:${PORT}`,
    browserName,
    launchOptions: browserName === "chromium" ? { executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] } : {},
    viewport: { width: 1360, height: 900 },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: `npx next start -p ${PORT}`, url: `http://localhost:${PORT}/api/health`, reuseExistingServer: true, timeout: 60_000 },
});
