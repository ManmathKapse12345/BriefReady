import Link from "next/link";
import type { Metadata } from "next";
import { TestItRun } from "@/components/TestItRun";

export const metadata: Metadata = { title: "Test it · BriefReady", description: "Rate the app on a client request you received. Takes about 3 minutes." };

export default function TestIt() {
  return (
    <main className="mx-auto max-w-[760px] px-4 pb-20 pt-6 sm:px-6">
      <Link href="/" className="tap text-[14px] font-medium text-accent underline-offset-4 hover:underline">
        Back to the app
      </Link>
      <h1 className="mt-4 text-[30px] font-semibold tracking-tight">Test it on a real request</h1>
      <p className="mt-2 max-w-[68ch] text-mute">
        Paste a request a client sent you, check each line the app found, and copy your result. It takes about 3 minutes. The analysis runs in your browser and nothing is stored or sent by this page.
      </p>
      <TestItRun />
    </main>
  );
}
