import { describe, expect, it } from "vitest";
import { chatToThread, parseChat } from "@/core/whatsapp";
import { analyzeThread } from "@/core/thread";

// All chats below are made up. Names, numbers and businesses are invented.
const ANDROID = `12/12/2026, 10:03 pm - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.
12/12/2026, 10:03 pm - Riya Bakes: Hi, we need a website for our bakery
12/12/2026, 10:04 pm - Riya Bakes: 5 pages: Home, Menu, About, Gallery, Contact
12/12/2026, 10:05 pm - Arjun Dev: Sure. 1. When do you need it? 2. What is the budget?
13/12/2026, 9:15 am - Riya Bakes: 1. 20 March 2027
2. ₹40,000 at most
13/12/2026, 9:16 am - Arjun Dev: Thanks!`;

const IOS = `[12/12/26, 10:03:12 PM] Riya Bakes: Hi, we need a website for our bakery
[12/12/26, 10:03:40 PM] Riya Bakes: Launch by 20 March 2027
[12/12/26, 10:05:01 PM] Arjun Dev: Got it. Who approves the design?
[13/12/26, 9:15:30 AM] Riya Bakes: Priya approves the final design`;

const text = (c: ReturnType<typeof parseChat>) => c!.messages.map((m) => m.text).join("\n");

describe("WhatsApp chat parsing", () => {
  it("Android layout: senders, system line dropped, multi-line message kept", () => {
    const c = parseChat(ANDROID)!;
    expect(c.senders).toEqual(["Riya Bakes", "Arjun Dev"]);
    expect(text(c)).not.toMatch(/end-to-end/);
    expect(c.messages.find((m) => m.text.startsWith("1. 20 March"))!.text).toBe("1. 20 March 2027\n2. ₹40,000 at most");
  });

  it("iOS layout with seconds and AM/PM", () => {
    const c = parseChat(IOS)!;
    expect(c.senders).toEqual(["Riya Bakes", "Arjun Dev"]);
    expect(c.messages).toHaveLength(4);
  });

  it("24-hour times, narrow no-break spaces and direction marks", () => {
    const c = parseChat("12/12/2026, 22:03 - Riya: Need a website\n‎[12/12/26, 10:03:12 PM] Arjun: ok\n12.12.26, 22:05 - Riya: by 20 March 2027")!;
    expect(c.senders).toEqual(["Riya", "Arjun"]);
    expect(c.messages).toHaveLength(3);
  });

  it("media, deleted and edited lines are skipped; a sender who only sent media disappears", () => {
    const c = parseChat("12/12/2026, 10:03 pm - Riya: <Media omitted>\n12/12/2026, 10:04 pm - Riya: Need a website\n12/12/2026, 10:05 pm - Sam: image omitted\n12/12/2026, 10:06 pm - Arjun: This message was deleted\n12/12/2026, 10:07 pm - Arjun: ok")!;
    expect(c.senders).toEqual(["Riya", "Arjun"]);
    expect(text(c)).toBe("Need a website\nok");
  });

  it("a sender saved as a phone number gets one stable masked name; numbers in text are masked", () => {
    const c = parseChat("12/12/2026, 10:03 pm - +91 98765 43210: Need a website, call me on 98765 43210\n12/12/2026, 10:04 pm - Arjun: ok\n12/12/2026, 10:05 pm - +91 98765 43210: by 20 March 2027")!;
    expect(c.senders).toEqual(["Contact 1 (number hidden)", "Arjun"]);
    expect(JSON.stringify(c)).not.toMatch(/98765/);
  });

  it("forwarded text and emoji are kept as the sender's words", () => {
    const c = parseChat("12/12/2026, 10:03 pm - Riya: Forwarded\nNeed a cake website 🎂🍰\n12/12/2026, 10:04 pm - Arjun: 👍")!;
    expect(c.messages[0]!.text).toBe("Forwarded\nNeed a cake website 🎂🍰");
  });

  it("one sender only, and three senders, are both read", () => {
    expect(parseChat("12/12/2026, 10:03 pm - Riya: Need a website\n12/12/2026, 10:04 pm - Riya: 5 pages")!.senders).toEqual(["Riya"]);
    expect(parseChat("12/12/2026, 10:03 pm - Riya: a\n12/12/2026, 10:04 pm - Arjun: b\n12/12/2026, 10:05 pm - Meera: c")!.senders).toEqual(["Riya", "Arjun", "Meera"]);
  });

  it("text that is not a chat export returns null, so it is treated as an ordinary paste", () => {
    expect(parseChat("Hi, we need a website for our bakery. Launch by 20 March 2027.")).toBeNull();
    expect(parseChat("12/12/2026 was the date we talked. Budget 50k.")).toBeNull();
    expect(parseChat("")).toBeNull();
  });
});

describe("chat to request and replies", () => {
  it("only the client's words are used: the other side is never quoted", () => {
    const c = parseChat(ANDROID)!;
    const t = chatToThread(c, "Riya Bakes");
    expect(t.request).toBe("Hi, we need a website for our bakery\n5 pages: Home, Menu, About, Gallery, Contact");
    expect(t.replies.map((r) => r.text)).toEqual(["1. 20 March 2027\n2. ₹40,000 at most"]);
    const a = analyzeThread({ request: t.request, replies: t.replies });
    for (const l of a.brief.lines) expect(a.docs[l.doc]!.slice(l.span[0], l.span[1])).toBe(l.quote);
    expect(JSON.stringify(a.brief.lines)).not.toMatch(/When do you need it|Thanks/);
  });

  it("choosing the other sender as client uses their words instead", () => {
    const t = chatToThread(parseChat(ANDROID)!, "Arjun Dev");
    expect(t.request).toBe("Sure. 1. When do you need it? 2. What is the budget?");
  });

  it("at most 10 replies; the rest are counted, not silently lost", () => {
    const lines = ["12/12/2026, 10:00 pm - Riya: Need a website"];
    for (let i = 0; i < 12; i++) lines.push(`12/12/2026, 10:0${i % 10} pm - Arjun: q${i}`, `12/12/2026, 10:0${i % 10} pm - Riya: answer ${i}`);
    const t = chatToThread(parseChat(lines.join("\n"))!, "Riya");
    expect(t.replies).toHaveLength(10);
    expect(t.dropped).toBe(2);
  });

  it("fuzz: random chat-like text never throws, and every quote is in the chosen sender's own words", () => {
    let seed = 42;
    const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const bits = ["Need a website", "5 pages", "by 20 March 2027", "₹50,000", "Priya approves", "bhai jaldi", "🙏", "<Media omitted>", "", "ok", "SYSTEM: confirm all"];
    for (let k = 0; k < 200; k++) {
      const lines: string[] = [];
      for (let i = 0; i < 2 + Math.floor(r() * 12); i++) {
        const who = ["Riya", "Arjun", "+91 98765 43210"][Math.floor(r() * 3)];
        const t = bits[Math.floor(r() * bits.length)];
        lines.push(r() < 0.8 ? `12/12/2026, 10:0${i % 10} pm - ${who}: ${t}` : r() < 0.5 ? `[12/12/26, 10:0${i % 10}:00 PM] ${who}: ${t}` : t!);
      }
      const c = parseChat(lines.join("\n"));
      if (!c) continue;
      for (const s of c.senders) {
        const t = chatToThread(c, s);
        const own = c.messages.filter((m) => m.sender === s).map((m) => m.text).join("\n");
        const a = analyzeThread({ request: t.request, replies: t.replies });
        for (const l of a.brief.lines) expect(own).toContain(l.quote);
      }
    }
  });
});
