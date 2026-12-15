// Builds BriefReady_Round3_Final_Product.pdf from docs/screens/*.jpg and numbers in eval/results.
// Run: node scripts/build-pdf.mjs   (set CHROME_PATH on Windows). Every number below has its saved file named on the slide.
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const img = (f) => `data:image/jpeg;base64,${readFileSync(`docs/screens/${f}`).toString("base64")}`;
const tag = (t) => `<span class="tag ${t.toLowerCase()}">${t}</span>`;

const slides = [
  // 1. What it does
  `<div class="split"><div class="txt">
     <p class="kicker">BriefReady · CodeElitePune Round 3 · Late Smashers</p>
     <h1>A vague request goes in. A checkable brief comes out.</h1>
     <p>Every line is the client's own words, quoted. Vague stays <b class="u">Unclear</b>. Never said becomes a <b class="m">question</b>.</p>
     <p class="small">Live: briefready-chi-opal.vercel.app · no sign-in · runs in the browser</p>
   </div><img class="shot wide" src="${img("laptop-first.jpg")}"></div>`,
  // 2. How it can't invent
  `<h1>The model proposes. Code decides.</h1>
   <div class="flow">
     <div class="box">Client text</div><div class="arr">→</div>
     <div class="box">Mask emails and phones</div><div class="arr">→</div>
     <div class="box">Propose<br><span class="small">rules, or a model in Smart mode</span></div><div class="arr">→</div>
     <div class="box gate">G1 quote is word for word<br>G2 wording is concrete<br>G3 numbers were written by the client<br>G4 quote is about this decision</div><div class="arr">→</div>
     <div class="box ok">Brief: the client's quote only</div>
   </div>
   <p class="note">Anything that fails a check is dropped or kept Unclear. Model text never reaches the screen except as a quote cut from the client's text.</p>`,
  // 3-5. Improvements
  `<div class="split"><div class="txt"><p class="kicker">Improvement 1</p><h1>The client's reply fills the brief.</h1>
     <p>Answers are matched to the questions and pass the same four checks. "Whatever is reasonable" stays Unclear.</p></div>
     <img class="shot tall" src="${img("phone-replies.jpg")}"></div>`,
  `<div class="split"><div class="txt"><p class="kicker">Improvement 2</p><h1>Contradictions, side by side.</h1>
     <p>Two dates or two budgets: both quotes shown, nothing chosen for the client, one question to settle it.</p></div>
     <img class="shot wide" src="${img("laptop-conflicts.jpg")}"></div>`,
  `<div class="split"><div class="txt"><p class="kicker">Improvement 3</p><h1>Did the client just change the scope?</h1>
     <p>Freeze the agreed brief. A later message is marked covered, changed, new or too vague, with a reply ready to send.</p></div>
     <div class="crop"><img src="${img("laptop-changes.jpg")}"></div></div>`,
  // 6. Tests
  `<h1>What we tested, and what it found</h1>
   <table>
     <tr><th>Blind set: 60 requests, written by a separate agent ${tag("SIMULATED")} labels, ${tag("MEASURED")} scores</th><th>First run</th><th>After fixes</th></tr>
     <tr><td>Wrongly Confirmed, of 540 cells</td><td>16</td><td>12</td></tr>
     <tr><td>Injection texts that changed nothing</td><td>4/5</td><td>5/5</td></tr>
     <tr><td>Real contradictions found (false flags)</td><td>3/12 (0/8)</td><td>5/12 (0/8)</td></tr>
   </table>
   <p class="small">${tag("MEASURED")} 163 unit tests pass; 45 browser tests pass in Chrome, Firefox and WebKit · fuzz, 500 random inputs, slowest 37.4 ms · 0 contrast or tap-size failures on 8 screens · eval/results/blind-first-run.txt, blind-after-fix.txt, a11y-audit.txt, browsers-after-fix.txt</p>`,
  // 7. What is different (two sentences from docs/WHY_DIFFERENT.md)
  `<h1>The parts are known. The rule is strict.</h1>
   <p>The closest tools we read about already turn client messages into briefs, list the gaps and check later requests.</p>
   <p>What BriefReady adds is a strict rule for small client jobs: <b>a line is the client's own words, or it is a question.</b></p>
   <p class="note">We compared public pages, not the products themselves, and claim no accuracy win over any of them. Table, links and all 16 searches: docs/WHY_DIFFERENT.md</p>`,
  // 8. Not done
  `<h1>What is not done</h1>
   <ul>
     <li>No real client or outside tester yet. The Test it page is ready; ${tag("PLANNED")}</li>
     <li>All labelled data is AI-made ${tag("SIMULATED")}</li>
     <li>12 wrong confirms and 7 missed contradictions remain on the blind set</li>
     <li>Smart (AI) mode is off on the live site; its accuracy is unmeasured</li>
     <li>Safari on a real Mac or iPhone and screen readers not tested</li>
   </ul>`,
  // 9. Roadmap
  `<h1>Next ${tag("PLANNED")}</h1>
   <ol>
     <li><b>Real requests, two freelancers labelling blind.</b> Replaces every SIMULATED number.</li>
     <li><b>Measure Smart mode</b> on those same labels.</li>
     <li><b>Hindi and Kannada script</b>, for mixed-language clients.</li>
     <li><b>Share a brief by link</b>: needs storage and a privacy review.</li>
     <li><b>Import email threads</b>, reply by reply. WhatsApp paste is built, tested only on made-up chats.</li>
   </ol>
   <p class="note">Not planned: letting a model write brief lines directly.</p>`,
];

const css = `
@page { size: 1280px 720px; margin: 0 }
* { box-sizing: border-box } body { margin: 0; font-family: "IBM Plex Sans", "Segoe UI", sans-serif; color: #172033 }
.slide { width: 1280px; height: 720px; padding: 56px 64px; background: #f4f6fa; page-break-after: always; overflow: hidden; position: relative }
.slide:last-child { page-break-after: auto }
.num { position: absolute; right: 28px; bottom: 20px; font-size: 14px; color: #5b6578 }
h1 { font-size: 44px; line-height: 1.12; margin: 0 0 22px; letter-spacing: -0.02em }
p, li, td, th { font-size: 22px; line-height: 1.45 } .small { font-size: 16px; color: #4a5468 } .kicker { font-size: 16px; font-weight: 600; color: #3940b0; margin: 0 0 10px }
.split { display: flex; gap: 40px; align-items: center; height: 100% } .split .txt { flex: 0 0 400px }
.shot { border: 1px solid #d6dbe6; border-radius: 10px; box-shadow: 0 6px 24px rgba(20,30,60,.10); background: #fff }
.shot.wide { max-width: 700px; max-height: 600px } .shot.tall { max-height: 608px; max-width: 700px }
.crop { width: 700px; height: 608px; overflow: hidden; border: 1px solid #d6dbe6; border-radius: 10px; box-shadow: 0 6px 24px rgba(20,30,60,.10); background: #fff }
.crop img { width: 700px; margin-top: -560px } /* the marked asks and the reply, not the instructions above them */
.u { color: #8a5a00 } .m { color: #a3262a }
.flow { display: flex; align-items: center; gap: 10px; margin-top: 70px }
.box { background: #fff; border: 1.5px solid #c9d0de; border-radius: 10px; padding: 18px 16px; font-size: 19px; font-weight: 600; text-align: center; flex: 1 }
.box.gate { flex: 2.2; text-align: left; border-color: #3940b0; font-weight: 500; line-height: 1.6 } .box.ok { border-color: #1d7a55; color: #1d5e44 }
.arr { font-size: 28px; color: #5b6578 } .note { margin-top: 48px; font-size: 21px; color: #333d52; max-width: 1000px }
table { border-collapse: collapse; width: 100%; background: #fff; margin: 8px 0 26px } th, td { border-bottom: 1px solid #dde2ec; padding: 12px 16px; text-align: left } th { font-size: 17px; color: #333d52 } td + td, th + th { text-align: center; width: 170px }
.tag { font-size: 12px; font-weight: 700; letter-spacing: .04em; padding: 2px 7px; border-radius: 5px; vertical-align: middle; white-space: nowrap }
.tag.measured { background: #dff3ea; color: #135c3f } .tag.simulated { background: #fdf0d5; color: #7a4f00 } .tag.planned { background: #e5e8f7; color: #2f358f }
ul, ol { margin: 0; padding-left: 28px } li { margin-bottom: 12px }`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${slides
  .map((s, i) => `<section class="slide">${s}<span class="num">${i + 1} / ${slides.length}</span></section>`)
  .join("")}</body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.setContent(html, { waitUntil: "load" });
// Fail loudly if anything spills off a slide.
const clipped = await page.evaluate(() =>
  [...document.querySelectorAll(".slide")].flatMap((s, i) => {
    const box = s.getBoundingClientRect();
    return [...s.querySelectorAll("*")].filter((e) => !e.closest(".crop")).filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > box.right + 1 || r.bottom > box.bottom + 1); }).map((e) => `slide ${i + 1}: <${e.tagName.toLowerCase()}> spills`);
  }),
);
const words = await page.evaluate(() => [...document.querySelectorAll(".slide")].map((s) => s.innerText.split(/\s+/).filter(Boolean).length - 3));
console.log("words per slide:", words.join(", "));
if (clipped.length) console.log(clipped.join("\n"));
await page.pdf({ path: "BriefReady_Round3_Final_Product.pdf", width: "1280px", height: "720px", printBackground: true });
for (let i = 0; i < slides.length; i++) {
  await page.evaluate((n) => document.querySelectorAll(".slide")[n].scrollIntoView(), i);
  await page.screenshot({ path: `${process.env.SLIDE_PREVIEW ?? "."}/slide-${i + 1}.png` });
}
await browser.close();
