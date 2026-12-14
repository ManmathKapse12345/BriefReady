/**
 * Reads a pasted WhatsApp chat export (Android or iOS layout) so the client's own words can be picked out.
 * Message dates are ignored on purpose: dd/mm against mm/dd cannot be told apart, and nothing here needs them.
 * Runs in the browser only. Emails and phone numbers are masked before anything is shown or stored.
 */
import { maskPii } from "./mask";
import { analyzeThread, type Reply } from "./thread";
import { toDoc } from "./compile";

export type ChatMessage = { sender: string; text: string };
export type Chat = { senders: string[]; messages: ChatMessage[] };

const TIME = String.raw`\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:[\s  ]*[ap]\.?\s?m\.?)?`;
const DATE = String.raw`\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}`;
const MARKS = String.raw`[‎‏‪-‮]*`;
// Android: "12/12/2026, 10:03 pm - Name: text"   iOS: "[12/12/26, 10:03:12 PM] Name: text"
const ANDROID = new RegExp(String.raw`^${MARKS}${DATE},?\s+${TIME}\s+[-–]\s+(.*)$`, "i");
const IOS = new RegExp(String.raw`^${MARKS}\[${DATE},?\s+${TIME}\]\s+(.*)$`, "i");
/** After the time stamp: "Name: text". A line with no "Name:" is a system line ("Messages and calls are end-to-end encrypted"). */
const SENDER = /^([^:\n]{1,60}?):\s?([\s\S]*)$/;
const SKIP = /^[‎\s]*(?:<media omitted>|<attached:.*>|(?:image|video|audio|sticker|gif|document) omitted|this message was deleted|you deleted this message|null|<this message was edited>)\s*$/i;
const PHONE_NAME = /^[+\d][\d\s().-]{7,}$/;

export const MAX_REPLIES = 10;

/** Returns null when fewer than two lines look like chat lines: the text is then treated as an ordinary paste. */
export function parseChat(raw: string): Chat | null {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const msgs: ChatMessage[] = [];
  let headers = 0;
  let last: ChatMessage | null = null;
  for (const line of lines) {
    const m = ANDROID.exec(line) ?? IOS.exec(line);
    if (m) {
      headers++;
      const body = SENDER.exec(m[1] as string);
      if (!body) {
        last = null; // system line
        continue;
      }
      last = { sender: (body[1] as string).replace(/[‎‏‪-‮]/g, "").trim(), text: body[2] as string };
      msgs.push(last);
    } else if (last) {
      last.text += `\n${line}`; // a message that runs over several lines
    }
  }
  if (headers < 2) return null;
  // Stable masked names for senders saved as phone numbers, so one number stays one sender.
  const names = new Map<string, string>();
  const nameOf = (s: string) => {
    if (!names.has(s)) names.set(s, PHONE_NAME.test(s) ? `Contact ${[...names.values()].filter((v) => v.startsWith("Contact ")).length + 1} (number hidden)` : maskPii(s).masked);
    return names.get(s) as string;
  };
  const messages = msgs
    .map((m) => ({ sender: nameOf(m.sender), text: maskPii(m.text.split("\n").filter((l) => !SKIP.test(l)).join("\n").trim()).masked }))
    .filter((m) => m.text.length > 0);
  const senders = [...new Set(messages.map((m) => m.sender))];
  return { senders, messages };
}

/**
 * The client's first block of messages becomes the request; each later block of theirs that follows someone else's
 * message becomes a reply (up to 10). Only the client's words are used; the other side is never quoted.
 */
export function chatToThread(chat: Chat, client: string): { request: string; replies: Reply[]; dropped: number } {
  const blocks: { client: boolean; text: string }[] = [];
  for (const m of chat.messages) {
    const mine = m.sender === client;
    const prev = blocks[blocks.length - 1];
    if (prev && prev.client === mine) prev.text += `\n${m.text}`;
    else blocks.push({ client: mine, text: m.text });
  }
  const own = blocks.filter((b) => b.client).map((b) => b.text);
  const request = own[0] ?? "";
  const later = own.slice(1);
  const replies: Reply[] = [];
  for (const text of later.slice(0, MAX_REPLIES)) {
    // Each reply is matched to the questions the freelancer would have sent at that point, as when pasted by hand.
    const asked = toDoc(analyzeThread({ request, replies }).brief).questions.map((q) => q.decision ?? null);
    replies.push({ text, asked });
  }
  return { request, replies, dropped: Math.max(0, later.length - MAX_REPLIES) };
}
