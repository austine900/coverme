"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  EyeOff,
  FlaskConical,
  Lock,
  PlayCircle,
  ReceiptText,
  RotateCcw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DEMO_CAMPAIGNS } from "@/lib/data";
import { getOverlay } from "@/lib/store";
import { DonatePanel } from "@/components/DonatePanel";
import { MilestoneTimeline } from "@/components/MilestoneTimeline";
import { SeesVsHidden } from "@/components/SeesVsHidden";
import { DemoBadge, ProgressRing, Reveal } from "@/components/ui";

const STEPS = [
  {
    icon: EyeOff,
    title: "See a live campaign — not a donor list",
    body: "Funke's campaign is live immediately — no approval. 72% progress, spending-plan milestones, no amounts/names/total.",
  },
  {
    icon: Lock,
    title: "Give privately",
    body: "Use the donate panel: anonymous participation via the live Flap Launcher on BSC testnet (test tBNB). Watch only the % and donor count move in the UI.",
  },
  {
    icon: Building2,
    title: "Beneficiary paid whatever is raised",
    body: "At deadline: launch if Flap floor met (45% payout / 55% pool), else direct payout of all raised. No refunds, milestones display only.",
  },
  {
    icon: ReceiptText,
    title: "Keep a private receipt",
    body: "Your receipt proves your gift to whoever you choose to show — family, employer matching, tax — without publishing it.",
  },
];

/** Judge mode: the whole product in about 60 seconds, no wallet required. */
export default function DemoPage() {
  const campaign = DEMO_CAMPAIGNS[0];
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [percent, setPercent] = useState(campaign.percent);
  const [donors, setDonors] = useState(campaign.donorCount);
  const [donated, setDonated] = useState(false);

  useEffect(() => {
    const overlay = getOverlay(campaign.id);
    setPercent(Math.min(100, campaign.percent + overlay.extraPercent));
    setDonors(campaign.donorCount + overlay.extraDonors);
  }, [campaign.id, campaign.percent, campaign.donorCount]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <p className="inline-flex items-center gap-2 rounded-full bg-amber-soft px-4 py-1.5 text-sm font-bold uppercase tracking-widest text-[#7a4a12]">
          <FlaskConical className="h-4 w-4" aria-hidden /> Judge demo · no wallet needed
        </p>
        <h1 className="mt-5 font-display text-5xl font-semibold leading-tight sm:text-6xl">
          CoverMe in 60 seconds.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          Campaign stories are labelled demos. The donate panel is live on BSC
          testnet via the Flap Launcher — contributions send test tBNB only.
        </p>
      </Reveal>

      {/* Guided steps */}
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Demo steps">
        {STEPS.map((s, i) => {
          const active = i === step;
          const done = i < step || (i === 1 && donated);
          return (
            <li key={s.title}>
              <button
                onClick={() => setStep(i)}
                aria-current={active ? "step" : undefined}
                className={`h-full w-full rounded-[1.5rem] p-5 text-left ring-1 transition ${
                  active
                    ? "bg-ink text-cream shadow-xl shadow-ink/25 ring-ink"
                    : "bg-cream ring-line hover:bg-sand/70"
                }`}
              >
                <span className="flex items-center justify-between">
                  <s.icon className={`h-6 w-6 ${active ? "text-amber-warm" : "text-emerald"}`} aria-hidden />
                  {done && <Check className={`h-5 w-5 ${active ? "text-amber-warm" : "text-emerald"}`} aria-hidden />}
                </span>
                <span className="mt-3 block font-display text-lg font-semibold leading-snug">
                  {i + 1}. {s.title}
                </span>
                <span className={`mt-1.5 block text-sm leading-relaxed ${active ? "text-cream/80" : "text-ink-soft"}`}>
                  {s.body}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-8">
          <motion.section
            key={step}
            initial={{ opacity: 0, y: reduce ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
            className="rounded-[2rem] bg-cream p-6 ring-1 ring-line sm:p-8"
            aria-label={`Step ${step + 1}: ${STEPS[step].title}`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <DemoBadge />
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-deep">
                <BadgeCheck className="h-4 w-4" aria-hidden /> Live campaign
              </span>
              <span className="text-sm text-ink-soft">{campaign.location}</span>
            </div>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight">{campaign.title}</h2>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <ProgressRing percent={percent} size={132} />
              <div className="text-[15px] leading-relaxed">
                <p><strong>{donors}</strong> private donors</p>
                <p>Goal <strong>{campaign.goalLabel}</strong> (public)</p>
                <p>{campaign.daysLeft} days left</p>
                <p className="mt-2 max-w-xs text-sm text-ink-soft">
                  Individual amounts never appear in the UI or events. Honest
                  limit: Flap BNB tx value is visible on the explorer.
                </p>
              </div>
            </div>
            {step >= 2 && (
              <div className="mt-8 border-t border-line pt-7">
                <h3 className="mb-5 font-display text-2xl font-semibold">Spending plan (milestones)</h3>
                <MilestoneTimeline milestones={campaign.milestones} percent={percent} />
              </div>
            )}
            {step === 3 && (
              <p className="mt-6 rounded-3xl bg-mint/70 p-5 leading-relaxed ring-1 ring-emerald/20" role="status">
                {donated
                  ? "You donated in this demo — open your private receipt from the panel. It shows your amount to you alone, ready to share selectively."
                  : "Donate in the panel first (simulation), then open the private receipt it issues — proof you control."}
              </p>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              {step < 3 ? (
                <button
                  onClick={() => setStep(step + 1)}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep"
                >
                  Next step <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              ) : (
                <button
                  onClick={() => setStep(0)}
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden /> Run it again
                </button>
              )}
              <Link
                href={`/campaign/${campaign.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3 font-semibold ring-1 ring-line transition hover:bg-sand"
              >
                <PlayCircle className="h-4 w-4 text-emerald" aria-hidden /> Full campaign page
              </Link>
            </div>
          </motion.section>

          <Reveal>
            <h2 className="mb-5 font-display text-3xl font-semibold">The privacy split</h2>
            <SeesVsHidden />
          </Reveal>
        </div>

        <div className="lg:sticky lg:top-24">
          <DonatePanel
            campaign={campaign}
            onDonated={(p, d) => {
              setPercent(p);
              setDonors(d);
              setDonated(true);
              setStep(2);
            }}
          />
          <p className="mt-4 rounded-3xl bg-amber-soft/70 px-5 py-4 text-sm leading-relaxed text-[#7a4a12]">
            <strong>Honest demo note:</strong> seeded campaign story; donation
            contributes test tBNB to the live Flap demo Launcher on BSC
            testnet. Receipt stored only in this browser.
          </p>
        </div>
      </div>
    </div>
  );
}
