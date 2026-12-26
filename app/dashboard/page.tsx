"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Check,
  Clock,
  Eye,
  EyeOff,
  FileLock2,
  FlaskConical,
  KeyRound,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DEMO_CAMPAIGNS } from "@/lib/data";
import { getOverlay } from "@/lib/store";
import { MilestoneTimeline } from "@/components/MilestoneTimeline";
import { DemoBadge, ProgressRing, Reveal } from "@/components/ui";

interface QueueItem {
  id: string;
  kind: "Campaign" | "Milestone proof";
  title: string;
  detail: string;
  evidenceHash: string;
  submitted: string;
  status: "waiting" | "approved" | "rejected";
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: "q1",
    kind: "Milestone proof",
    title: "Funke's surgery — Milestone 2 surgery bill",
    detail: "Hospital invoice + admission note. Approving releases the 40% tranche to the hospital when the 80% threshold is met.",
    evidenceHash: "0xdemo…7c2e",
    submitted: "Demo queue item",
    status: "waiting",
  },
  {
    id: "q2",
    kind: "Campaign",
    title: "New school-fees campaign (demo)",
    detail: "Fee invoice and student ID checked privately. Public would see only the Verified badge.",
    evidenceHash: "0xdemo…b904",
    submitted: "Demo queue item",
    status: "waiting",
  },
  {
    id: "q3",
    kind: "Milestone proof",
    title: "Street transformer — supplier pro-forma",
    detail: "Supplier quote for the 50% deposit tranche. Release goes to the supplier, not the association.",
    evidenceHash: "0xdemo…51ad",
    submitted: "Demo queue item",
    status: "waiting",
  },
];

export default function DashboardPage() {
  const campaign = DEMO_CAMPAIGNS[0];
  const [tab, setTab] = useState<"organizer" | "verifier">("organizer");
  const [percent, setPercent] = useState(campaign.percent);
  const [donors, setDonors] = useState(campaign.donorCount);
  const [decrypted, setDecrypted] = useState(false);
  const [releaseRequested, setReleaseRequested] = useState(false);
  const [queue, setQueue] = useState(INITIAL_QUEUE);

  useEffect(() => {
    const overlay = getOverlay(campaign.id);
    setPercent(Math.min(100, campaign.percent + overlay.extraPercent));
    setDonors(campaign.donorCount + overlay.extraDonors);
  }, [campaign.id, campaign.percent, campaign.donorCount]);

  // Demo-only illustrative aggregate derived from the seeded % — labelled as such.
  const demoAggregateUsdt = Math.round((percent / 100) * campaign.goalUsdt);

  function decide(id: string, status: "approved" | "rejected") {
    setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-emerald">
          <FlaskConical className="h-4 w-4" aria-hidden /> Dashboard · demo data
        </p>
        <h1 className="mt-3 font-display text-5xl font-semibold leading-tight sm:text-6xl">
          Your campaign, your keys.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          Organizers can selectively decrypt their exact aggregate. Verifiers
          approve campaigns and milestone proof. The public still sees only a
          percentage. Everything on this page is labelled demo data.
        </p>
      </Reveal>

      <div className="mt-9 inline-flex rounded-full bg-cream p-1.5 ring-1 ring-line" role="tablist" aria-label="Dashboard role">
        {(
          [
            ["organizer", "Organizer view"],
            ["verifier", "Verifier queue"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-full px-5 py-2.5 font-semibold transition ${
              tab === value ? "bg-ink text-cream" : "text-ink-soft hover:bg-sand"
            }`}
          >
            {label}
            {value === "verifier" && (
              <span className="ml-2 rounded-full bg-amber-warm px-2 py-0.5 text-xs font-bold text-ink">
                {queue.filter((q) => q.status === "waiting").length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "organizer" ? (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-[2rem] bg-cream p-6 ring-1 ring-line sm:p-8" aria-label="Your demo campaign">
            <div className="flex items-center gap-2">
              <DemoBadge />
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-deep">
                <BadgeCheck className="h-4 w-4" aria-hidden /> Verified need
              </span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-semibold">{campaign.title}</h2>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <ProgressRing percent={percent} size={128} />
              <dl className="space-y-2.5 text-[15px]">
                <div className="flex items-center gap-2 font-medium">
                  <Users className="h-4 w-4 text-emerald" aria-hidden /> {donors} private donors
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Clock className="h-4 w-4 text-emerald" aria-hidden /> {campaign.daysLeft} days left
                </div>
                <div className="font-medium">Goal {campaign.goalLabel} (public)</div>
              </dl>
            </div>

            <div className="mt-7 rounded-3xl bg-ink p-6 text-cream">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-warm">
                <KeyRound className="h-4 w-4" aria-hidden /> Selective decryption — organizer only
              </p>
              {decrypted ? (
                <div role="status">
                  <p className="mt-3 font-display text-4xl font-semibold">
                    {demoAggregateUsdt.toLocaleString()} USDT
                    <span className="ml-2 align-middle text-base font-normal text-cream/70">
                      ≈ ₦{(demoAggregateUsdt * 1500).toLocaleString("en-NG")} est.
                    </span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-cream/75">
                    Demo figure derived from the seeded percentage. In the live
                    flow this aggregate is decrypted for your key only — donors
                    and individual amounts stay encrypted even from you.
                  </p>
                  <button
                    onClick={() => setDecrypted(false)}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/25 transition hover:bg-white/20"
                  >
                    <EyeOff className="h-4 w-4" aria-hidden /> Hide again
                  </button>
                </div>
              ) : (
                <div>
                  <p className="mt-3 font-mono text-xl tracking-widest text-cream/60" aria-label="Exact total encrypted">
                    •••• USDT encrypted
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-cream/75">
                    The public sees {Math.round(percent)}%. You — and only you —
                    can decrypt the exact aggregate.
                  </p>
                  <button
                    onClick={() => setDecrypted(true)}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-warm px-5 py-2.5 font-semibold text-ink transition hover:bg-[#f2c063]"
                  >
                    <Eye className="h-4 w-4" aria-hidden /> Decrypt my exact total (demo)
                  </button>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/campaign/${campaign.id}`}
                className="rounded-full bg-emerald px-5 py-2.5 font-semibold text-cream transition hover:bg-emerald-deep"
              >
                View public page
              </Link>
              <button
                onClick={() => setReleaseRequested(true)}
                disabled={releaseRequested}
                className="rounded-full bg-paper px-5 py-2.5 font-semibold ring-1 ring-line transition hover:bg-sand disabled:opacity-60"
              >
                {releaseRequested
                  ? "Milestone release requested (demo)"
                  : "Request milestone 2 release"}
              </button>
            </div>
            {releaseRequested && (
              <p className="mt-3 text-sm text-ink-soft" role="status">
                Demo: in the live flow your proof goes to the verifier queue;
                escrow releases to the hospital only after approval and the
                80% encrypted threshold check.
              </p>
            )}
          </section>

          <section aria-label="Milestones">
            <h2 className="mb-5 font-display text-3xl font-semibold">Milestones</h2>
            <MilestoneTimeline milestones={campaign.milestones} percent={percent} />
          </section>
        </div>
      ) : (
        <section className="mt-8" aria-label="Verifier queue">
          <div className="flex items-start gap-3 rounded-[2rem] bg-mint/70 p-6 ring-1 ring-emerald/20">
            <ShieldCheck className="mt-1 h-7 w-7 shrink-0 text-emerald-deep" aria-hidden />
            <p className="leading-relaxed text-ink">
              <strong>Verifier role (demo).</strong> Evidence documents are
              private to you; the public sees your badge and the proof hash,
              never the documents. Approving a milestone releases escrow to
              the institution — you never touch the money either. Decisions
              here are local demo state.
            </p>
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {queue.map((item) => (
              <article key={item.id} className="flex h-full flex-col rounded-[1.75rem] bg-cream p-6 ring-1 ring-line">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink-soft">
                    {item.kind}
                  </span>
                  <DemoBadge />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold leading-snug">{item.title}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-soft">{item.detail}</p>
                <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft">
                  <FileLock2 className="h-4 w-4 text-emerald" aria-hidden />
                  Evidence private · hash {item.evidenceHash}
                </p>
                {item.status === "waiting" ? (
                  <div className="mt-5 flex gap-2">
                    <button
                      onClick={() => decide(item.id, "approved")}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald px-4 py-2.5 font-semibold text-cream transition hover:bg-emerald-deep"
                    >
                      <Check className="h-4 w-4" aria-hidden /> Approve
                    </button>
                    <button
                      onClick={() => decide(item.id, "rejected")}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-paper px-4 py-2.5 font-semibold ring-1 ring-line transition hover:bg-red-50 hover:text-red-700"
                    >
                      <X className="h-4 w-4" aria-hidden /> Reject
                    </button>
                  </div>
                ) : (
                  <p
                    role="status"
                    className={`mt-5 rounded-full px-4 py-2.5 text-center font-semibold ${
                      item.status === "approved"
                        ? "bg-mint text-emerald-deep"
                        : "bg-red-50 text-red-800"
                    }`}
                  >
                    {item.status === "approved" ? "Approved (demo decision)" : "Rejected (demo decision)"}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
