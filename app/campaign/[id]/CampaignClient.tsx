"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Clock,
  ExternalLink,
  MapPin,
  RotateCcw,
  Share2,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Campaign } from "@/lib/data";
import { BSC_TESTNET } from "@/lib/abi";
import { FLAP_LAUNCHER, IS_FLAP_LIVE } from "@/lib/flap";
import { campaignSharePath, getLocalCampaign, getOverlay } from "@/lib/store";
import { DonatePanel } from "@/components/DonatePanel";
import { MilestoneTimeline } from "@/components/MilestoneTimeline";
import { CampaignArt, DemoBadge, ProgressRing, Reveal } from "@/components/ui";

export function CampaignClient({ campaign }: { campaign: Campaign }) {
  const [percent, setPercent] = useState(campaign.percent);
  const [donors, setDonors] = useState(campaign.donorCount);
  const [copied, setCopied] = useState(false);
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    const local = campaign.source === "local" ? getLocalCampaign(campaign.id) : null;
    setPageUrl(local ? `${window.location.origin}${campaignSharePath(local)}` : window.location.href);
    const overlay = getOverlay(campaign.id);
    setPercent(Math.min(100, campaign.percent + overlay.extraPercent));
    setDonors(campaign.donorCount + overlay.extraDonors);
  }, [campaign.id, campaign.percent, campaign.donorCount]);

  function shareUrl() {
    const local = campaign.source === "local" ? getLocalCampaign(campaign.id) : null;
    return local ? `${window.location.origin}${campaignSharePath(local)}` : window.location.href;
  }
  async function share() {
    const url = shareUrl();
    const text = `${campaign.title} — private giving, public proof on CoverMe.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: campaign.title, text, url });
        return;
      }
      throw new Error("no native share");
    } catch {
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      } catch {
        /* clipboard unavailable */
      }
    }
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${campaign.title} — you can give privately, nobody sees your amount.${campaign.source === "local" ? "" : " (Demo campaign)"} ${pageUrl}`,
  )}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        href="/campaigns"
        className="inline-flex items-center gap-2 font-semibold text-ink-soft transition hover:text-emerald-deep"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> All campaigns
      </Link>

      <div className="mt-6 grid items-start gap-14 lg:grid-cols-[1.15fr_0.85fr]">
        <div>

          <Reveal delay={0.05}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1"><BadgeCheck className="h-4 w-4" aria-hidden /> Live — no approval</span>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft">
                <MapPin className="h-4 w-4" aria-hidden /> {campaign.location}
              </span>
              <span className="text-sm font-medium text-ink-soft">
                Organized by {campaign.organizer} · for {campaign.beneficiary}
              </span>
            </div>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              {campaign.title}
            </h1>
            <p className="mt-4 inline-flex rounded-full bg-amber-soft/70 px-4 py-1.5 text-sm font-semibold text-[#7a4a12]">{campaign.source === "local" ? "Community campaign · stored in this browser" : "Demo story · testnet only, never real money"}</p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">{campaign.story[0]}</p>
            {campaign.story.length > 1 && (
              <details className="mt-4 max-w-xl">
                <summary className="cursor-pointer font-semibold text-emerald-deep">Read more</summary>
                {campaign.story.slice(1).map((para) => (<p key={para.slice(0,32)} className="mt-4 leading-relaxed text-ink-soft">{para}</p>))}
              </details>)}
          </Reveal>

          <Reveal>
            <h2 className="mb-5 mt-16 font-display text-3xl font-semibold">Spending plan (milestones)</h2>
            <MilestoneTimeline milestones={campaign.milestones} percent={percent} />
          </Reveal>


          <Reveal>
            <details className="mt-14"><summary className="cursor-pointer font-display text-2xl font-semibold">Updates</summary><div className="mt-5">
            <div className="space-y-3">
              {campaign.updates.map((u) => (
                <article key={u.text} className="rounded-3xl bg-cream p-5 ring-1 ring-line">
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald">{u.when}</p>
                  <p className="mt-1.5 leading-relaxed text-ink-soft">{u.text}</p>
                </article>
              ))}
            </div></div></details>
          </Reveal>
        </div>

        {/* Sticky rail */}
        <div id="donate" className="scroll-mt-24 space-y-5 lg:sticky lg:top-24">
          <Reveal delay={0.08}>
            <DonatePanel
              campaign={campaign}
              onDonated={(p, d) => {
                setPercent(p);
                setDonors(d);
              }}
            />
          </Reveal>

          <Reveal>
            <section className="rounded-[2rem] bg-cream p-6 ring-1 ring-line sm:p-7" aria-label="Campaign progress">
              <div className="flex items-center gap-5">
                <ProgressRing percent={percent} size={124} />
                <dl className="space-y-2.5 text-[15px]">
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-widest text-ink-soft">Goal (public)</dt>
                    <dd className="font-display text-2xl font-semibold">{campaign.goalLabel}</dd>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <Users className="h-4 w-4 text-emerald" aria-hidden /> {donors} private donors
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <Clock className="h-4 w-4 text-emerald" aria-hidden /> {campaign.daysLeft} days left
                  </div>
                </dl>
              </div>
              <p className="mt-4 text-sm text-ink-soft">Amounts stay private. Only % is public.</p>
              <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
                <div className="flex gap-2.5">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden />
                  <span>
                    <strong>Payout:</strong> {campaign.payoutTo}
                  </span>
                </div>
                <div className="flex gap-2.5">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden />
                  <span>
                    <strong>Payout policy:</strong> {campaign.payoutPolicy}
                  </span>
                </div>
              </dl>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  onClick={() => void share()}
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-emerald-deep"
                >
                  <Share2 className="h-4 w-4" aria-hidden />
                  {copied ? "Link copied" : "Share campaign"}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-emerald-deep ring-1 ring-emerald/25 transition hover:bg-emerald hover:text-cream"
                >
                  Share on WhatsApp
                </a>
                {IS_FLAP_LIVE && (
                  <a
                    href={`${BSC_TESTNET.explorer}/address/${FLAP_LAUNCHER}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-semibold ring-1 ring-line transition hover:bg-sand"
                  >
                    Flap Launcher on BSCScan <ExternalLink className="h-4 w-4" aria-hidden />
                  </a>
                )}
              </div>
            </section>
          </Reveal>
        </div>
      </div>
      <a href="#donate" className="fixed inset-x-4 bottom-4 z-40 rounded-full bg-emerald py-4 text-center text-lg font-semibold text-cream shadow-2xl lg:hidden">Donate privately</a>
    </div>
  );
}
