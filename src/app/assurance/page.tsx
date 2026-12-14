import Link from "next/link";
import type { Metadata } from "next";
import { AssuranceRun } from "@/components/AssuranceRun";

export const metadata: Metadata = { title: "Assurance · BriefReady" };

export default function Assurance() {
  return (
    <main className="mx-auto max-w-[980px] px-4 pb-20 pt-6 sm:px-6">
      <Link href="/" className="tap text-[14px] font-medium text-accent underline-offset-4 hover:underline">
        Back to the app
      </Link>
      <h1 className="mt-4 text-[30px] font-semibold tracking-tight">Assurance</h1>
      <p className="mt-2 max-w-[68ch] text-mute">
        Every number below is computed in your browser right now, from the same code the app runs. Each one carries a label so you know what kind of evidence it is.
      </p>
      <dl className="mt-4 grid max-w-[720px] gap-2 text-[13px] sm:grid-cols-3">
        <div className="rounded-md border border-line bg-paper px-3 py-2">
          <dt className="font-semibold">MEASURED</dt>
          <dd className="text-mute">The code ran and printed it.</dd>
        </div>
        <div className="rounded-md border border-line bg-paper px-3 py-2">
          <dt className="font-semibold">SIMULATED</dt>
          <dd className="text-mute">Hand-made data, not real clients.</dd>
        </div>
        <div className="rounded-md border border-line bg-paper px-3 py-2">
          <dt className="font-semibold">PLANNED</dt>
          <dd className="text-mute">Not built yet.</dd>
        </div>
      </dl>
      <div className="mt-8">
        <AssuranceRun />
      </div>
    </main>
  );
}
