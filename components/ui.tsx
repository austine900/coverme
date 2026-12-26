"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import type { Campaign } from "@/lib/data";

/** Scroll reveal that fully respects prefers-reduced-motion. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7a4a12] ring-1 ring-amber-warm/50 ${className}`}
    >
      <FlaskConical className="h-3 w-3" aria-hidden />
      Demo
    </span>
  );
}

/** Animated percentage ring — the public face of an encrypted total. */
export function ProgressRing({
  percent,
  size = 132,
  stroke = 11,
  label,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative inline-flex items-center justify-center"
      role="img"
      aria-label={label ?? `${Math.round(clamped)} percent of goal raised`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-sand)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (clamped / 100) * c }}
          transition={
            reduce ? { duration: 0 } : { duration: 1.1, ease: [0.22, 1, 0.36, 1] }
          }
        />
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0e7a5f" />
            <stop offset="100%" stopColor="#e8a33d" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-display font-semibold leading-none text-ink"
          style={{ fontSize: size * 0.3 }}
        >
          {Math.round(clamped)}%
        </span>
        <span className="mt-1 text-[11px] font-medium uppercase tracking-widest text-ink-soft">
          of goal
        </span>
      </div>
    </div>
  );
}

/** Progress bar variant for cards. */
export function ProgressBar({ percent }: { percent: number }) {
  const reduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-sand"
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${Math.round(clamped)} percent of goal raised`}
    >
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-emerald to-amber-warm"
        initial={{ width: 0 }}
        whileInView={{ width: `${clamped}%` }}
        viewport={{ once: true }}
        transition={reduce ? { duration: 0 } : { duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

/**
 * Campaign artwork: warm gradient + serif monogram + soft arcs.
 * Deliberately abstract — demo campaigns must not use fake photos of people.
 */
export function CampaignArt({
  campaign,
  className = "h-44",
}: {
  campaign: Campaign;
  className?: string;
}) {
  const { from, via, to, monogram } = campaign.art;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${via} 55%, ${to})` }}
      aria-hidden
    >
      <svg className="absolute inset-0 h-full w-full opacity-30" preserveAspectRatio="none" viewBox="0 0 400 200">
        <circle cx="330" cy="-30" r="130" fill="none" stroke="#fffdf8" strokeWidth="1.5" />
        <circle cx="330" cy="-30" r="90" fill="none" stroke="#fffdf8" strokeWidth="1.5" />
        <circle cx="330" cy="-30" r="52" fill="none" stroke="#fffdf8" strokeWidth="1.5" />
        <path d="M0 170 Q 120 110 240 155 T 400 140 V200 H0 Z" fill="#16211c" opacity="0.18" />
      </svg>
      <span className="absolute -bottom-7 left-5 font-display text-[7.5rem] font-semibold leading-none text-cream/90 drop-shadow-lg">
        {monogram}
      </span>
      <span className="absolute right-4 top-4 rounded-full bg-ink/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-cream backdrop-blur-sm">
        {campaign.category}
      </span>
    </div>
  );
}
