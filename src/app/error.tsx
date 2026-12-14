"use client";

import Link from "next/link";

/** Shown if a page crashes. Saved data stays in this browser; reloading usually fixes it. */
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-[640px] px-4 pb-20 pt-16 sm:px-6">
      <h1 className="text-[28px] font-semibold tracking-tight">Something went wrong on this page</h1>
      <p className="mt-2 text-mute">Nothing was sent anywhere. Try again, or clear the saved data from the main page if it keeps happening.</p>
      <p className="mt-6 flex flex-wrap gap-4 text-[15px] font-medium">
        <button type="button" onClick={reset} className="tap rounded-md bg-ink px-4 text-white">
          Try again
        </button>
        <Link href="/" className="tap text-accent underline-offset-4 hover:underline">
          Open BriefReady
        </Link>
      </p>
    </main>
  );
}
