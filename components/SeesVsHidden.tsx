"use client";

import { Eye, EyeOff, KeyRound } from "lucide-react";
import { Reveal } from "./ui";

const PUBLIC = [
  "Goal, deadline and milestones",
  "Progress as a percentage",
  "Donor count (never amounts)",
  "Live immediately — no approval badge",
  "Milestone spending plan (display only)",
  "Deadline payout status",
];

const HIDDEN = [
  "Who gave, and how much they gave",
  "Exact total raised (coercion shield)",
  "Medical / school documents",
  "Beneficiary's full identity & finances",
  "Donor list — there is no leaderboard",
];

const SELECTIVE = [
  "Organizer sees aggregate progress",
  "Donor holds a private receipt to share",
  "Beneficiary payout details beyond public story",
];

/** The sees-vs-hidden panel: the whole product in one visual. */
export function SeesVsHidden({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`grid gap-4 ${compact ? "" : "md:grid-cols-3"}`}>
      <Reveal>
        <section className="h-full rounded-[1.75rem] bg-mint/70 p-6 ring-1 ring-emerald/20">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-emerald-deep">
            <Eye className="h-5 w-5" aria-hidden /> Everyone can verify
          </h3>
          <ul className="mt-4 space-y-2.5 text-[15px] leading-snug text-ink">
            {PUBLIC.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </Reveal>
      <Reveal delay={0.08}>
        <section className="h-full rounded-[1.75rem] bg-ink p-6 text-cream shadow-xl shadow-ink/20">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
            <EyeOff className="h-5 w-5 text-amber-warm" aria-hidden /> Nobody can see
          </h3>
          <ul className="mt-4 space-y-2.5 text-[15px] leading-snug text-cream/90">
            {HIDDEN.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-warm" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </Reveal>
      <Reveal delay={0.16}>
        <section className="h-full rounded-[1.75rem] bg-amber-soft/60 p-6 ring-1 ring-amber-warm/30">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-[#7a4a12]">
            <KeyRound className="h-5 w-5" aria-hidden /> Shared only by choice
          </h3>
          <ul className="mt-4 space-y-2.5 text-[15px] leading-snug text-ink">
            {SELECTIVE.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-warm" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-soft">
            Selective disclosure, not public exposure. Privacy with an audit trail.
          </p>
        </section>
      </Reveal>
    </div>
  );
}
