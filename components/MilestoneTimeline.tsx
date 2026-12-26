"use client";

import { motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, Check, FileCheck2, Lock, Timer } from "lucide-react";
import type { Milestone } from "@/lib/data";

const STATUS = {
  released: { label: "Released", icon: Check, chip: "bg-emerald text-cream", dot: "bg-emerald text-cream ring-emerald/30" },
  verified: { label: "Verified", icon: BadgeCheck, chip: "bg-mint text-emerald-deep", dot: "bg-mint text-emerald-deep ring-emerald/30" },
  pending: { label: "In progress", icon: Timer, chip: "bg-amber-soft text-[#7a4a12]", dot: "bg-amber-soft text-[#7a4a12] ring-amber-warm/40" },
  locked: { label: "Locked in escrow", icon: Lock, chip: "bg-sand text-ink-soft", dot: "bg-sand text-ink-soft ring-line" },
} as const;

/** Milestone escrow timeline with a drawn progress spine. */
export function MilestoneTimeline({
  milestones,
  percent,
}: {
  milestones: Milestone[];
  percent: number;
}) {
  const reduce = useReducedMotion();
  return (
    <ol className="relative space-y-6">
      <span className="absolute bottom-3 left-[19px] top-3 w-0.5 rounded bg-sand" aria-hidden />
      <motion.span
        className="absolute left-[19px] top-3 w-0.5 origin-top rounded bg-gradient-to-b from-emerald to-amber-warm"
        style={{ height: "calc(100% - 24px)" }}
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: Math.min(1, percent / 100) }}
        viewport={{ once: true }}
        transition={reduce ? { duration: 0 } : { duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden
      />
      {milestones.map((m, i) => {
        const s = STATUS[m.status];
        const Icon = s.icon;
        return (
          <li key={m.title} className="relative flex gap-4 pl-0">
            <span
              className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-4 ring-paper ${s.dot}`}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 rounded-3xl bg-cream p-5 ring-1 ring-line">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-lg font-semibold">
                  <span className="mr-2 text-sm font-bold uppercase tracking-widest text-ink-soft">
                    Milestone {i + 1}
                  </span>
                  {m.title}
                </h4>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${s.chip}`}>
                  {s.label}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-emerald-deep">
                {m.sharePct}% of goal · unlocks at {m.thresholdPct}% raised
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{m.detail}</p>
              {m.proofHash && (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-xs font-semibold text-emerald-deep">
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden />
                  Proof of spend anchored · {m.proofHash} (demo)
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
