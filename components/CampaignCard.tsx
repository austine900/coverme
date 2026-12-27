"use client";

import Link from "next/link";
import { BadgeCheck, Clock, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import type { Campaign } from "@/lib/data";
import { getOverlay } from "@/lib/store";
import { DemoBadge, ProgressBar } from "./ui";

/** Campaign card: % + donor count + milestones only. Never amounts raised,
 *  never donor amounts. */
export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const [percent, setPercent] = useState(campaign.percent);
  const [donors, setDonors] = useState(campaign.donorCount);

  useEffect(() => {
    const overlay = getOverlay(campaign.id);
    setPercent(Math.min(100, campaign.percent + overlay.extraPercent));
    setDonors(campaign.donorCount + overlay.extraDonors);
  }, [campaign.id, campaign.percent, campaign.donorCount]);


  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-cream shadow-[0_10px_40px_-18px_rgb(22_33_28/0.35)] ring-1 ring-line transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-20px_rgb(11_93_72/0.45)]">
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-ink-soft">{campaign.category}</span>
          {campaign.source === "local" ? <span className="inline-flex items-center rounded-full bg-mint px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-deep ring-1 ring-emerald/25">Community campaign</span> : <DemoBadge />}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-deep"><BadgeCheck className="h-4 w-4" aria-hidden /> Live — no approval</span>
        </div>
        <h3 className="mt-3 font-display text-[1.45rem] font-semibold leading-snug">
          <Link href={`/campaign/${campaign.id}`} className="transition hover:text-emerald-deep">
            {campaign.title}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-soft">
          <MapPin className="h-4 w-4" aria-hidden /> {campaign.location} · for {campaign.beneficiary}
        </p>

        <div className="mt-5">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-3xl font-semibold text-emerald-deep">
              {Math.round(percent)}%
            </span>
            <span className="text-sm text-ink-soft">of {campaign.goalLabel} goal</span>
          </div>
          <div className="mt-2">
            <ProgressBar percent={percent} />
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            Amounts hidden — progress public, donors private.
          </p>
        </div>

        <dl className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line/80 pt-4 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-emerald" aria-hidden />
            {donors} private donors
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-emerald" aria-hidden />
            {campaign.daysLeft} days left
          </span>
          <span>
            {campaign.milestones.length} spending-plan milestones
          </span>
        </dl>
        <Link href={`/campaign/${campaign.id}`} className="mt-5 rounded-full bg-emerald-deep px-5 py-3 text-center font-semibold text-cream transition hover:bg-emerald">Donate privately</Link>
      </div>
    </article>
  );
}
