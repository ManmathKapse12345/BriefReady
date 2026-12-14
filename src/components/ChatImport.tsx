"use client";

import { useState } from "react";
import type { Chat } from "@/core/whatsapp";
import { Button } from "./ui";

/** Shown after a WhatsApp chat export is pasted: the person says which sender is the client. Nothing is chosen for them. */
export function ChatImport({ chat, onPick, onCancel }: { chat: Chat; onPick: (client: string) => void; onCancel: () => void }) {
  const [client, setClient] = useState<string | null>(chat.senders.length === 1 ? (chat.senders[0] as string) : null);
  return (
    <section aria-labelledby="chat-title" className="rounded-lg border border-accent/40 bg-paper p-4" data-testid="chat-import">
      <h2 id="chat-title" className="text-[16px] font-semibold">
        This looks like a WhatsApp chat
      </h2>
      <p className="mt-1 text-[14px] text-mute">
        Only the client&apos;s messages are used. Their first messages become the request; each later message after yours becomes a reply. Phone numbers are hidden.
      </p>
      <fieldset className="mt-3">
        <legend className="text-[14px] font-medium">Which sender is the client?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {chat.senders.map((s) => (
            <label key={s} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line px-3 text-[14px] has-[:checked]:border-accent has-[:checked]:bg-accent/5">
              <input type="radio" name="chat-client" value={s} checked={client === s} onChange={() => setClient(s)} />
              {s}
            </label>
          ))}
        </div>
      </fieldset>
      <ol className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded border border-line bg-white p-2 text-[13px]" aria-label="Messages in the chat">
        {chat.messages.map((m, i) => (
          <li key={i} className={client && m.sender !== client ? "text-mute opacity-60" : ""} data-client={client === m.sender || undefined}>
            <span className="font-medium">{m.sender}:</span> <span className="whitespace-pre-wrap">{m.text}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" disabled={!client} onClick={() => client && onPick(client)}>
          {client ? `Use ${client}'s messages` : "Choose the client first"}
        </Button>
        <Button onClick={onCancel}>Not a chat: paste it as it is</Button>
      </div>
    </section>
  );
}
