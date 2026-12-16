/**
 * Accessibility audit of the running app: text contrast (WCAG AA), touch targets at 390 px, and controls with no name.
 * Start the app first (npm run build && npx next start -p 3100), then:
 *   CHROME_PATH=... npx tsx scripts/a11y-audit.ts http://localhost:3100
 * Prints a report; save it to eval/results/a11y-audit.txt.
 */
import { chromium, type Page } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3100";

async function audit(page: Page) {
  return page.evaluate(() => {
    const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) =>
      [r!, g!, b!].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    // Background: walk up until a solid colour; blend translucent layers over it.
    const bgOf = (el: Element | null): number[] => {
      const layers: number[][] = [];
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        const a = c.length > 3 ? c[3]! : 1;
        if (a > 0) layers.push([c[0]!, c[1]!, c[2]!, a]);
        if (a >= 1) break;
      }
      let out = [255, 255, 255];
      for (const [r, g, b, a] of layers.reverse()) out = [r! * a! + out[0]! * (1 - a!), g! * a! + out[1]! * (1 - a!), b! * a! + out[2]! * (1 - a!)];
      return out;
    };
    const low: string[] = [];
    let checked = 0;
    const seen = new Set<string>();
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!own || el.closest(":disabled")) continue; // WCAG 1.4.3 exempts inactive controls
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (st.visibility === "hidden" || st.display === "none" || r.width === 0 || st.opacity === "0") continue;
      const fg = parse(st.color);
      let fa = fg.length > 3 ? fg[3]! : 1;
      for (let e: Element | null = el; e; e = e.parentElement) fa *= Number(getComputedStyle(e).opacity); // faded text has less contrast
      const bg = bgOf(el);
      const f = [0, 1, 2].map((i) => fg[i]! * fa + bg[i]! * (1 - fa));
      const [l1, l2] = [lum(f), lum(bg)].sort((a, b) => b - a);
      const ratio = (l1! + 0.05) / (l2! + 0.05);
      const size = parseFloat(st.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(st.fontWeight) >= 700);
      const need = large ? 3 : 4.5;
      checked++;
      if (ratio < need) {
        const key = `${st.color} on rgb(${bg.map(Math.round).join(",")})`;
        if (!seen.has(key)) low.push(`${ratio.toFixed(2)} < ${need}: "${el.textContent!.trim().slice(0, 40)}" ${key}`);
        seen.add(key);
      }
    }
    const small: string[] = [];
    for (const el of Array.from(document.querySelectorAll("button, a[href], [role=tab], select, input, textarea, summary"))) {
      const box = ["checkbox", "radio"].includes((el as HTMLInputElement).type) ? (el.closest("label") ?? el) : el; // a checkbox or radio is tapped through its label
      const r = box.getBoundingClientRect();
      if (r.width === 0 || getComputedStyle(el).visibility === "hidden") continue;
      const inline = el.tagName === "A" && getComputedStyle(el).display === "inline";
      if (inline) continue; // links inside a sentence are exempt (WCAG 2.5.8 inline exception)
      if (r.height < 43.5 || r.width < 43.5) small.push(`${Math.round(r.width)}x${Math.round(r.height)} ${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}"`);
    }
    const unnamed = Array.from(document.querySelectorAll("button, select, input, textarea, [role=tab]"))
      .filter((el) => {
        const id = el.getAttribute("id");
        const label = (id && document.querySelector(`label[for="${id}"]`)) || el.closest("label");
        return !(el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || label || (el.textContent ?? "").trim() || (el as HTMLInputElement).type === "hidden");
      })
      .map((el) => el.outerHTML.slice(0, 80));
    return { checked, low, small, unnamed };
  });
}

async function main() {
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const out: string[] = [`ACCESSIBILITY AUDIT  MEASURED by scripts/a11y-audit.ts on ${base}. Contrast: WCAG AA (4.5:1 text, 3:1 large). Targets: 44x44 px at 390 px wide.`];
for (const width of [390, 1360]) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  await page.addInitScript("window.__name = (f) => f"); // tsx names functions with a helper the page does not have
  for (const [name, path, act] of [
    ["app, first load", "/", null],
    ["app, Replies demo", "/", "Client reply"],
    ["app, Conflicts demo", "/", "Contradictions"],
    ["app, Changes demo", "/", "Change check"],
    ["app, WhatsApp chat panel", "/", "Paste your own"],
    ["Test it", "/test-it", null],
    ["Assurance", "/assurance", null],
    ["404", "/no-such-page", null],
  ] as const) {
    await page.goto(base + path);
    await page.evaluate(() => window.localStorage.clear());
    if (act) await page.getByRole("button", { name: new RegExp(act) }).click();
    if (path === "/test-it") await page.getByLabel("Client request", { exact: true }).fill("Need a 5 page website by 20 March 2027. Budget around 20k.");
    if (act === "Paste your own") {
      await page.getByRole("textbox", { name: /Paste the client.s request/ }).fill("12/12/2026, 10:03 pm - Riya: Need a website for our bakery\n12/12/2026, 10:05 pm - Arjun: What is the budget?\n12/12/2026, 10:09 pm - Riya: 1. 20 March 2027");
      await page.getByRole("radio", { name: "Riya" }).check(); // the other sender is shown dimmed
    }
    await page.waitForTimeout(300);
    const r = await audit(page);
    out.push(`\n[${width}px] ${name}: ${r.checked} text elements checked, ${r.low.length} below AA, ${r.unnamed.length} controls without a name${width === 390 ? `, ${r.small.length} targets under 44 px` : ""}`);
    out.push(...r.low.map((x) => `  contrast ${x}`), ...r.unnamed.map((x) => `  no name: ${x}`));
    if (width === 390) out.push(...r.small.map((x) => `  small target ${x}`));
  }
  await page.close();
}
await browser.close();
console.log(out.join("\n"));
}
void main();
