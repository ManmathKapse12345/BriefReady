import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found · BriefReady" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[640px] px-4 pb-20 pt-16 sm:px-6">
      <p className="font-mono text-[13px] text-mute">404</p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-2 text-mute">The address may be mistyped, or the page was moved. BriefReady has three pages: the app, Assurance and Test it.</p>
      <p className="mt-6 flex flex-wrap gap-4 text-[15px] font-medium">
        <Link href="/" className="tap text-accent underline-offset-4 hover:underline">
          Open BriefReady
        </Link>
        <Link href="/assurance" className="tap text-accent underline-offset-4 hover:underline">
          Assurance
        </Link>
        <Link href="/test-it" className="tap text-accent underline-offset-4 hover:underline">
          Test it
        </Link>
      </p>
    </main>
  );
}
