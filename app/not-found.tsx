import Link from "next/link";
import { EyeOff } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <EyeOff className="mx-auto h-14 w-14 text-emerald" aria-hidden />
      <h1 className="mt-5 font-display text-5xl font-semibold">Hidden a little too well</h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
        That page doesn&apos;t exist. The campaigns, demo and privacy explainer do.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/campaigns" className="rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep">
          Explore campaigns
        </Link>
        <Link href="/demo" className="rounded-full bg-cream px-6 py-3 font-semibold ring-1 ring-line transition hover:bg-sand">
          Judge demo
        </Link>
      </div>
    </div>
  );
}
