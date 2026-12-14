import { DECISIONS, type DecisionId } from "./decisions";
import { APPROVE_STRONG, MONTH, NUMWORD, ROLE_REL } from "./lexicon";
import { clauses, locateQuote, type Span } from "./text";

/**
 * Claims: small, comparable facts found in a piece of text (a page count, a date, an amount, who approves ...).
 * Two claims about the same thing that disagree are what conflict flags and the change-request check look for.
 * Every claim carries the client's exact words and where they sit, so nothing is shown that is not quoted.
 */

export type ClaimKey = "pagecount" | "pagelist" | "date" | "amount" | "approver" | "platform" | `count:${string}`;
export type Bound = "exact" | "max" | "min";

export type Claim = {
  key: ClaimKey;
  decision: DecisionId;
  /** The comparable value: "2027-03-20", "50000", "5", "wordpress". */
  canon: string;
  /** For people: how it reads on screen. */
  shown: string;
  quote: string;
  span: Span;
  /** Which text it came from: 0 is the request, 1 and up are replies. */
  doc: number;
  /** A soft claim (a milestone, a range, a bound, a recurring cost) never counts as a contradiction by itself. */
  soft: boolean;
  /** Soft only because of a bound word ("at most", "stretch"): still a real fact for the change-request check. */
  boundOnly?: boolean;
  /** Approver claims: what the person approves (design, content, budget ...). Empty means everything. */
  scope?: string;
  bound: Bound;
  /** Pages named in a list: how many. */
  items?: string[];
};

const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, single: 1,
  ek: 1, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10,
};
const toNum = (w: string): number => (/^\d/.test(w) ? Number(w.replace(/,/g, "")) : (NUM_WORDS[w.toLowerCase()] ?? NaN));

const MONTH_IDX = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const monthNo = (m: string) => MONTH_IDX.indexOf(m.slice(0, 3).toLowerCase()) + 1;
const pad = (n: number) => String(n).padStart(2, "0");

/** Dates the client wrote down, as year-month-day with "XXXX" when the year is missing. */
export function parseDates(s: string): { canon: string; span: Span }[] {
  const out: { canon: string; span: Span }[] = [];
  const taken: Span[] = [];
  const free = (a: number, b: number) => !taken.some(([x, y]) => a < y && x < b);
  const add = (canon: string, a: number, b: number) => {
    if (free(a, b)) {
      taken.push([a, b]);
      out.push({ canon, span: [a, b] });
    }
  };
  const dayFirst = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH})\\b\\.?(?:,?\\s+(\\d{4}))?`, "gi");
  for (const m of s.matchAll(dayFirst)) {
    const d = Number(m[1]);
    if (d < 1 || d > 31) continue;
    add(`${m[3] ?? "XXXX"}-${pad(monthNo(m[2] as string))}-${pad(d)}`, m.index as number, (m.index as number) + m[0].length);
  }
  const monthFirst = new RegExp(`\\b(${MONTH})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?:,\\s*)?\\d{4}\\b(?!\\s*(?:st|nd|rd|th|pages?)))(?:,?\\s+(\\d{4}))?`, "gi");
  for (const m of s.matchAll(monthFirst)) {
    const d = Number(m[2]);
    if (d < 1 || d > 31) continue;
    add(`${m[3] ?? "XXXX"}-${pad(monthNo(m[1] as string))}-${pad(d)}`, m.index as number, (m.index as number) + m[0].length);
  }
  for (const m of s.matchAll(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/g)) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    if (d < 1 || d > 31 || mo < 1 || mo > 12) continue;
    const y = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : "XXXX";
    add(`${y}-${pad(mo)}-${pad(d)}`, m.index as number, (m.index as number) + m[0].length);
  }
  return out.sort((a, b) => a.span[0] - b.span[0]);
}

/** Two dates are the same day. A missing year matches any year. */
export function sameDate(a: string, b: string): boolean {
  const [ya, ma, da] = a.split("-") as [string, string, string];
  const [yb, mb, db] = b.split("-") as [string, string, string];
  return ma === mb && da === db && (ya === "XXXX" || yb === "XXXX" || ya === yb);
}

const MONEY_A = /(?:₹|\brs\.?|\binr\b|\$|\busd\b|€|£)\s?(\d[\d,]*(?:\.\d+)?)\s?(k|lakhs?|lacs?|lac|l|cr|crores?|m|million)?\b/gi;
const MONEY_B = /\b(\d[\d,]*(?:\.\d+)?)\s?(k|lakhs?|lacs?|lac|cr|crores?|rupees|dollars|usd|inr)\b/gi;
const MONEY_C = /\b(?:budget|cost|price|pay|spend|afford|quote)\w*[^.\n;]{0,25}?\b(\d[\d,]*(?:\.\d+)?)\b(?!\s*(?:%|pages?|screens?|days?|weeks?|months?|years?|hours?|users?|products?|items?))/gi;

const unitMult = (u?: string) => {
  if (!u) return 1;
  const x = u.toLowerCase();
  if (x === "k") return 1e3;
  if (/^(lakhs?|lacs?|lac|l)$/.test(x)) return 1e5;
  if (/^(cr|crores?)$/.test(x)) return 1e7;
  if (x === "m" || x === "million") return 1e6;
  return 1;
};

export function parseAmounts(s: string): { value: number; span: Span }[] {
  const out: { value: number; span: Span }[] = [];
  const taken: Span[] = [];
  const free = (a: number, b: number) => !taken.some(([x, y]) => a < y && x < b);
  const add = (v: number, a: number, b: number) => {
    if (!Number.isNaN(v) && v > 0 && free(a, b)) {
      taken.push([a, b]);
      out.push({ value: v, span: [a, b] });
    }
  };
  for (const m of s.matchAll(MONEY_A)) add(parseFloat((m[1] as string).replace(/,/g, "")) * unitMult(m[2]), m.index as number, (m.index as number) + m[0].length);
  for (const m of s.matchAll(MONEY_B)) add(parseFloat((m[1] as string).replace(/,/g, "")) * unitMult(m[2]), m.index as number, (m.index as number) + m[0].length);
  for (const m of s.matchAll(MONEY_C)) {
    const a = (m.index as number) + m[0].lastIndexOf(m[1] as string);
    add(parseFloat((m[1] as string).replace(/,/g, "")), a, a + (m[1] as string).length);
  }
  // "twenty thousand rupees", "two lakh": amounts written in words.
  for (const m of s.matchAll(MONEY_WORDS)) {
    const n = (m[1] as string).toLowerCase().split(/[\s-]+/).reduce((t, w) => t + (WORD_N[w] ?? 0), 0);
    const unit = (m[2] as string).toLowerCase();
    add(n * (/^(?:thousand|haz|haj)/.test(unit) ? 1_000 : unit.startsWith("hundred") ? 100 : 100_000), m.index as number, (m.index as number) + m[0].length);
  }
  return out.sort((a, b) => a.span[0] - b.span[0]);
}

const WORD_N: Record<string, number> = { ek: 1, do: 2, teen: 3, paanch: 5, das: 10, bees: 20, pachees: 25, tees: 30, chaalis: 40, chalis: 40, pachaas: 50, pachas: 50, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// Only before a currency word or the end of a phrase, so "five thousand visitors" is not money.
const MONEY_WORDS = /\b((?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[\s-](?:one|two|three|four|five|six|seven|eight|nine))?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|ek|do|teen|paanch|das|bees|pachees|tees|chaalis|chalis|pachaas|pachas)\s+(thousand|hazaa?r|hajaa?r|lakhs?|lacs?|hundred)\b(?=\s*(?:rupees|rs\.?|inr|dollars|usd|only|budget|max|total|tak|[.,;!]|$))/gi;

/* ---------------------------------------------------------------------- */

const MILESTONE = /\b(?:first|draft|demo|beta|phase|milestone|review|preview|prototype|mock-?ups?|wireframes?|sample|stage|round|initial|interim|photos?|content|copy|text|logo|assets?|feedback|meeting|call|payment|advance|invoice|kick[- ]?off|start(?:ing)?|begin|pilot|trial|test(?:ing)?)\b/i;
const DATE_MARK = /(?:\b(?:(?:go[- ]live|launch|delivery|due|release|completion|handover)\s+date(?:\s+is)?|by|before|until|till|deadline(?:\s+(?:is|to|by|on))?|due(?:\s+(?:on|by|date|to))?|(?:launch\w*|go[- ]live|live|deliver\w*|ready|finish\w*|complete\w*|need\w*|want\w*|done|submit\w*)(?:\s+it)?(?:\s+(?:by|on|before|to|till|until))?|(?:push\w*|move\w*|shift\w*|postpone\w*|extend\w*|prepone\w*|bring\w*)(?:\s+[\w']+){0,4}?\s+(?:to|till|until|by|on))\s*[:\-]?\s*(?:the\s+)?)$/i;
const MONEY_CUE = /\b(?:budget|spend|spending|afford|pay|paying|paid|cost|costs|price|priced|quote|charge|fees?|total|allocat\w*|ceiling|investment|invest|rate)\b/i;
const AMT_BOUND = /\b(?:up to|upto|max(?:imum)?|at most|stretch|ideal(?:ly)?|min(?:imum)?|at least|starting|between|range|roughly|around|about|approx\w*|not more than|no more than)\b/i;
const AMT_RECUR = /\b(?:from|per (?:month|year|hour|day|page)|monthly|yearly|annual\w*|\/(?:month|year|mo|yr)|maintenance|hosting|extra|additional|advance|deposit|instal+ments?|hourly|retainer|each|per)\b/i;
const COUNT_SOFT = /\b(?:up to|upto|max(?:imum)?|at most|around|about|approx\w*|roughly|min(?:imum)?|at least|initially|to start|at first|first|later|eventually|future|grow\w*|over time|expect\w*|plan\w*|next year|more than|over|under|less than|per|each|every|within)\b/i;
const FUNC = new Set(["with", "in", "on", "for", "at", "and", "to", "of", "from", "that", "which", "who", "are", "is", "will", "should", "must", "can", "the", "our", "your", "we", "you", "they", "all", "by", "but", "so", "or", "as", "it", "has", "have", "need", "want", "each", "per"]);
const NOT_NOUN = new Set([
  "page", "screen", "day", "week", "month", "year", "hour", "minute", "second", "lakh", "lac", "crore", "percent", "thousand", "hundred", "rupee", "dollar", "slide", "section", "view",
  "st", "nd", "rd", "th", "am", "pm", "k", "cr", "usd", "inr", "version", "time", "step", "point", "kind", "sort", "type", "way", "more", "other", "such", "same", "different", "main", "new", "old", "own", "big", "small", "few", "lot", "bit", "pic", "px", "mb", "gb", "kb", "fps", "min", "sec", "ms",
]);

const norm = (n: string) => {
  const w = n.toLowerCase();
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (/(ses|xes|ches|shes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
};

const cap = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const PAGE_WORD =
  /^(?:home|homepage|about(?: us)?|contact(?: us)?|pricing|services?|gallery|blog|faq|login|sign-?up|checkout|cart|products?|shop|menu|careers|team|testimonials?|portfolio|booking|order|news|events?|projects?|work|offers?|reviews?|dashboard|profile|settings|search|cases?|stories|story|donate|programs?|privacy|terms|policy|media|press|resources?|support|help|clients?|partners?|location|locations|rooms?|classes|schedule|timetable|doctors?|treatments?|courses?|admissions?|fees?)$/i;

const splitItems = (t: string) =>
  t
    .split(/,|\band\b|&|\+|\/|;|\n|•/i)
    .map((x) => x.replace(/^[\s\-*•·]+|[\s.]+$/g, "").replace(/\s+pages?$/i, "").trim())
    .filter((x) => x && !/^(?:etc|more|others?|and more|so on|\.\.\.)$/i.test(x));

function listItems(t: string): string[] | null {
  const items = splitItems(t).filter((x) => x.split(/\s+/).length <= 3 && x.length <= 28);
  if (items.length < 2) return null;
  const pagey = items.filter((x) => PAGE_WORD.test(x)).length;
  if (pagey >= 2 && pagey >= items.length / 2) return items;
  if (items.length >= 4 && items.every((x) => x.split(/\s+/).length <= 2)) return items;
  return null;
}

/** All claims in one text. The text is the client's own words, so every quote is cut from it. */
export function extractClaims(text: string, doc: number): Claim[] {
  const out: Claim[] = [];
  const cls = clauses(text);
  const clauseAt = (pos: number) => cls.find((c) => pos >= c.start && pos < c.end);
  const push = (c: Omit<Claim, "doc">) => {
    // G1 for claims: the quote must be there, word for word.
    if (locateQuote(text, c.quote, c.span[0])) out.push({ ...c, doc });
  };

  // Dates that are deadlines: a marker word right before the date, and no milestone wording in the clause.
  for (const d of parseDates(text)) {
    const cl = clauseAt(d.span[0]);
    if (!cl) continue;
    const pre = text.slice(cl.start, d.span[0]).trimEnd();
    const mark = DATE_MARK.exec(`${pre} `.replace(/\s+$/, " "));
    if (!mark) continue;
    const a = cl.start + pre.length - mark[0].replace(/\s+$/, "").length;
    const quote = text.slice(Math.max(cl.start, a), d.span[1]);
    const soft = MILESTONE.test(cl.text);
    push({ key: "date", decision: "deadline", canon: d.canon, shown: cap(text.slice(d.span[0], d.span[1])), quote, span: [Math.max(cl.start, a), d.span[1]], soft, bound: "exact" });
  }

  // Money: an amount is only a budget claim in a clause that talks about money.
  for (const a of parseAmounts(text)) {
    const cl = clauseAt(a.span[0]);
    if (!cl) continue;
    if (!MONEY_CUE.test(cl.text)) continue;
    const from = Math.max(cl.start, a.span[0] - 22);
    let s0 = from;
    if (s0 > cl.start) {
      const sp = text.indexOf(" ", s0);
      if (sp !== -1 && sp < a.span[0]) s0 = sp + 1;
    }
    const recur = AMT_RECUR.test(cl.text);
    const bounded = AMT_BOUND.test(cl.text);
    push({ key: "amount", decision: "limits", canon: String(a.value), shown: cap(text.slice(a.span[0], a.span[1])), quote: text.slice(s0, a.span[1]), span: [s0, a.span[1]], soft: recur || bounded, boundOnly: bounded && !recur, bound: "exact" });
  }

  // Pages: a stated count, and pages that are named.
  const countRe = new RegExp(`\\b(${NUMWORD}|single)[\\s-]*(pages?|screens?)\\b`, "gi");
  for (const m of text.matchAll(countRe)) {
    const n = toNum(m[1] as string);
    if (Number.isNaN(n)) continue;
    const at = m.index as number;
    const cl = clauseAt(at);
    if (!cl) continue;
    const around = text.slice(Math.max(cl.start, at - 18), Math.min(cl.end, at + m[0].length + 8));
    const bound: Bound = /\b(?:up to|upto|max(?:imum)?|at most|not more than|no more than)\b/i.test(around) ? "max" : /\b(?:min(?:imum)?|at least|\+|plus|more than)\b/i.test(around) ? "min" : "exact";
    const s0 = /\b(?:maybe|about|around|approx\w*|roughly|up to|upto|max\w*|at most|at least|min\w*)\s+$/i.test(text.slice(cl.start, at)) ? at - (/\b[a-z]+\s+$/i.exec(text.slice(cl.start, at))?.[0].length ?? 0) : at;
    const e0 = /^\s*(?:max(?:imum)?|min(?:imum)?|only)\b/i.exec(text.slice(at + m[0].length)) ? at + m[0].length + (/^\s*\w+/.exec(text.slice(at + m[0].length))?.[0].length ?? 0) : at + m[0].length;
    const phased = /\b(?:initially|to start|start(?:ing)? with|at first|first|later|grow\w*|phase|eventually|future|expand\w*|next year|second|v2|stage)\b/i.test(cl.text);
    push({ key: "pagecount", decision: "pages", canon: String(n), shown: `${n} pages`, quote: text.slice(s0, e0), span: [s0, e0], soft: phased, bound });
  }
  const listRes = [
    /\b(?:\d+|[a-z]+)\s+(?:pages?|screens?)\s*\(([^)]{3,200})\)/gi,
    /\b(?:pages?|screens?)\s*(?:are|include|including|like|:|-)\s*([^.\n;]{3,200})/gi,
  ];
  const seenList = new Set<number>();
  for (const re of listRes) {
    for (const m of text.matchAll(re)) {
      const items = listItems(m[1] as string);
      if (!items) continue;
      const a = (m.index as number) + m[0].indexOf(m[1] as string);
      const startAt = re === listRes[0] ? a : (m.index as number);
      if (seenList.has(startAt)) continue;
      seenList.add(startAt);
      const e = a + (m[1] as string).length;
      const s0 = startAt;
      push({ key: "pagelist", decision: "pages", canon: String(items.length), shown: `${items.length} named`, quote: text.slice(s0, e).replace(/\)$/, ""), span: [s0, e - (text[e - 1] === ")" ? 1 : 0)], soft: false, bound: "exact", items });
    }
  }
  // A bullet list under a "pages:" line.
  const lines = text.split("\n");
  let off = 0;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i] as string;
    if (/\b(?:pages?|screens?)\b[^\n]*:\s*$/i.test(ln)) {
      const items: string[] = [];
      let endOff = off + ln.length;
      let k = i + 1;
      let o2 = off + ln.length + 1;
      while (k < lines.length && /^\s*(?:[-•*·]|\d{1,2}[.)])\s+\S/.test(lines[k] as string) && items.length < 14) {
        items.push((lines[k] as string).replace(/^\s*(?:[-•*·]|\d{1,2}[.)])\s+/, "").trim());
        endOff = o2 + (lines[k] as string).length;
        o2 += (lines[k] as string).length + 1;
        k++;
      }
      if (items.length >= 2) {
        const clean = items.filter((x) => x.split(/\s+/).length <= 4);
        if (clean.length >= 2 && clean.length === items.length)
          push({ key: "pagelist", decision: "pages", canon: String(clean.length), shown: `${clean.length} named`, quote: text.slice(off, endOff), span: [off, endOff], soft: false, bound: "exact", items: clean });
      }
    }
    off += ln.length + 1;
  }

  // Counts of other things ("3 gyms", "200 products").
  const thingRe = new RegExp(`\\b(\\d[\\d,]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\\s+((?:[a-z]+\\s)?[a-z]{3,})\\b`, "gi");
  for (const m of text.matchAll(thingRe)) {
    const at = m.index as number;
    const n = toNum(m[1] as string);
    if (Number.isNaN(n)) continue;
    const words = (m[2] as string).split(/\s+/);
    while (words.length > 1 && FUNC.has((words[words.length - 1] as string).toLowerCase())) words.pop();
    const head = norm(words[words.length - 1] as string);
    if (NOT_NOUN.has(head) || NOT_NOUN.has(norm(words[0] as string)) || /^(?:rs|inr|usd)$/.test(head)) continue;
    if (/(?:₹|rs\.?|\$|€|£)\s?$/i.test(text.slice(Math.max(0, at - 3), at))) continue;
    if (/^\d/.test(m[1] as string) && /^(?:k|lakh|lakhs|cr|crore|crores|rupees|dollars|%)/i.test(m[2] as string)) continue;
    if (parseDates(text.slice(Math.max(0, at - 4), at + m[0].length + 6)).length) continue;
    const cl = clauseAt(at);
    if (!cl) continue;
    const soft = COUNT_SOFT.test(cl.text);
    const end = at + m[0].length;
    push({ key: `count:${head}`, decision: "features", canon: String(n), shown: `${n} ${m[2]}`, quote: text.slice(at, end), span: [at, end], soft, bound: "exact" });
  }

  // Who approves.
  for (const cl of cls) {
    if (!APPROVE_STRONG.test(cl.text)) continue;
    const SCOPE = /\b(?:design|designs|content|copy|text|budget|payment|payments|invoice|legal|technical|code|photos?|images?|logo|colou?rs?|wording|first|draft|testing|test)\b/i;
    const nm =
      /\b((?:(?:Mr|Mrs|Ms|Dr)\.?\s+)?[A-Z][a-z]{2,})(?:\s*\([^)]{1,30}\))?(?:\s+from\s+(?:our|my|the)\s+\w+)?\s+(?:(?:will|has to|have to|must|needs to|is going to|should)\s+)?(?:approv|sign|decid|pick|choose|select|finali)/.exec(cl.text) ??
      /(?:approved by|sign(?:ed)?[- ]?off by|decided by|final (?:say|decision|word|call)(?: is| with| lies with| rests with)?|approval (?:from|by|of)|check with)\s+(?:our\s+|my\s+|the\s+)?((?:(?:Mr|Mrs|Ms|Dr)\.?\s+)?[A-Z][a-z]{2,})/.exec(cl.text);
    const has = /\b((?:(?:Mr|Mrs|Ms|Dr)\.?\s+)?[A-Z][a-z]{2,})\s+(?:has|gets|holds|owns|keeps)\s+(?:the\s+)?final\s+(?:say|decision|word|call)/.exec(cl.text);
    const role = ROLE_REL.exec(cl.text);
    let canon = "";
    let shown = "";
    const nmm = nm ?? has;
    if (nmm && !/^(?:She|They|Someone|People|Everyone|It|He|We|You|Please|Then|Also|Maybe|Just|Kindly|Can|Could|Would|Should|Must|And|But|So|Make|Need|Want|Our|Your|The)$/.test(nmm[1] as string)) {
      shown = (nmm[1] as string).replace(/^(?:Mr|Mrs|Ms|Dr)\.?\s+/, "");
      canon = shown.toLowerCase();
    } else if (role) {
      canon = role[0].toLowerCase().replace(/^(?:my|our|the)\s+/, "");
      shown = role[0];
    } else continue;
    push({ key: "approver", decision: "approver", canon, shown, quote: cl.text, span: [cl.start, cl.end], soft: false, scope: (SCOPE.exec(cl.text)?.[0] ?? "").toLowerCase().replace(/s$/, ""), bound: "exact" });
  }

  // Platform choices ("WordPress only").
  const PLAT = /\b(wordpress|shopify|wix|squarespace|webflow|magento|woocommerce)\b/gi;
  for (const cl of cls) {
    const names = new Set([...cl.text.matchAll(PLAT)].map((m) => (m[1] as string).toLowerCase()));
    if (names.size !== 1) continue;
    if (/\b(?:migrat\w*|move|moving|switch\w*|from|replace\w*|instead of|currently|existing|old|already|moved|not)\b/i.test(cl.text)) continue;
    const hard = /\b(?:only|must|use|using|built (?:on|in|with)|based on|on|with|in)\b/i.test(cl.text);
    const name = [...names][0] as string;
    push({ key: "platform", decision: "limits", canon: name, shown: name, quote: cl.text, span: [cl.start, cl.end], soft: !hard, bound: "exact" });
  }
  return out;
}

export const claimLabel = (c: Claim) => `${DECISIONS[c.decision].short}: “${c.quote}”`;
