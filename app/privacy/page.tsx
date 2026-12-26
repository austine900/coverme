import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { SeesVsHidden } from "@/components/SeesVsHidden";
import { Reveal } from "@/components/ui";

const MATRIX: [string, string, string, string, string][] = [
  // data, public, organizer, donor (own), verifier
  ["Donor identity", "Only if opted in", "No (default)", "Yes", "Only on dispute"],
  ["Donation amount in UI / events", "Never", "Aggregate only", "Yes", "Aggregate / dispute"],
  ["Donation amount (Zama supporting rail)", "Never", "Aggregate only", "Yes", "Aggregate / dispute"],
  ["Contribution tx value (Flap BNB rail)", "Visible on explorer — honest limit", "Aggregate", "Yes", "Aggregate"],
  ["Support token / pool", "Yes, after launch", "Yes", "Claim share", "Yes"],
  ["Total raised", "% only", "Exact (decrypt)", "—", "Exact"],
  ["Goal & milestones", "Yes", "Yes", "Yes", "Yes"],
  ["Beneficiary identity", "First name / category", "Yes", "—", "Full"],
  ["Medical / school docs", "Never", "Yes", "Never", "Yes (private)"],
  ["Proof of spend", "Badge + hash", "Yes", "Summary", "Full"],
  ["Refund status", "Count", "Aggregate", "Own", "Exact"],
];

const FLOW = [
  {
    icon: Lock,
    title: "Anonymous participation (Flap)",
    body: "Each campaign is a Flap Pool Launch Launcher. Donors contribute with a commitment receipt — no amount in the campaign UI or contract events, no donor list, no leaderboard.",
  },
  {
    icon: Calculator,
    title: "Launch, escrow, pool",
    body: "At target the Launcher launches a support token: 45% milestone escrow, 55% pool seed, donors claim support tokens pro-rata. Missed goal means refund. Zama FHE is the supporting amount-privacy layer for escrow totals.",
  },
  {
    icon: Eye,
    title: "Public proof only",
    body: "Progress percentage, donor count, milestones and proof-of-spend hashes are public. Individual amounts never appear in the UI.",
  },
  {
    icon: KeyRound,
    title: "Selective disclosure",
    body: "The organizer can decrypt their exact aggregate. A donor's private receipt proves their gift to whomever they choose. The verifier sees evidence privately.",
  },
];

const LIMITS = [
  {
    title: "Addresses and timing are public",
    body: "On the Flap BNB rail, tx value, address and timing are visible on the explorer. CoverMe hides amounts in UI/events and does not claim anonymity against chain analysis.",
  },
  {
    title: "Verifier trust remains",
    body: "A human (MVP) checks evidence before listing and before each release. Escrow, direct-to-institution payout and proof hashes shrink that trust; they don't remove it. Roadmap: institution attestation and verifier reputation.",
  },
  {
    title: "Testnet, demo data",
    body: "BSC testnet with labelled demo campaign stories. Flap factory + demo Launcher are live on testnet; contributions are test tBNB, no real money, no mainnet claims.",
  },
  {
    title: "No card or bank on-ramp yet",
    body: "Donors need stablecoins in the MVP. That's real friction versus a bank transfer, and the biggest adoption gap to close after the hackathon.",
  },
  {
    title: "Supporting layer status",
    body: "Zama FHE escrow is supporting tech with its own tests; the live Flap rail does not depend on the Zama relayer. We label which rail a claim belongs to.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-widest text-emerald">How privacy works</p>
        <h1 className="mt-3 max-w-4xl font-display text-5xl font-semibold leading-tight sm:text-6xl">
          The chain proves the money.
          <span className="block italic text-emerald-deep">It never sees the people.</span>
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-soft">
          CoverMe campaigns are Flap Pool Launch Launchers: private fundraising
          with anonymous participation on BNB Chain, milestone escrow and a
          support-token launch at target. Zama FHE is a supporting
          amount-privacy layer. This page explains exactly
          what is public, what is hidden, and where the honest limits are.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {FLOW.map((f, i) => (
          <Reveal key={f.title} delay={i * 0.07}>
            <article className="h-full rounded-[1.75rem] bg-cream p-7 ring-1 ring-line">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-emerald-deep">
                <f.icon className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="mt-5 font-display text-2xl font-semibold leading-snug">
                <span className="mr-2 text-base font-bold text-amber-warm">{i + 1}</span>
                {f.title}
              </h2>
              <p className="mt-2.5 leading-relaxed text-ink-soft">{f.body}</p>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <h2 className="mb-6 mt-16 font-display text-4xl font-semibold">Sees vs hidden</h2>
      </Reveal>
      <SeesVsHidden />

      <Reveal>
        <h2 className="mb-6 mt-16 font-display text-4xl font-semibold">The privacy matrix</h2>
      </Reveal>
      <Reveal>
        <div className="overflow-x-auto rounded-[1.75rem] bg-cream ring-1 ring-line">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <caption className="sr-only">
              Who can see what on CoverMe: public, organizer, donor, verifier
            </caption>
            <thead>
              <tr className="border-b border-line bg-sand/70">
                {["Data", "Public", "Organizer", "Donor (own)", "Verifier"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-4 font-display text-lg font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row) => (
                <tr key={row[0]} className="border-b border-line/70 last:border-0">
                  <th scope="row" className="px-5 py-3.5 font-semibold">{row[0]}</th>
                  {row.slice(1).map((cell, i) => (
                    <td
                      key={i}
                      className={`px-5 py-3.5 ${
                        cell === "Never"
                          ? "font-bold text-emerald-deep"
                          : "text-ink-soft"
                      }`}
                    >
                      {cell === "Never" ? (
                        <span className="inline-flex items-center gap-1.5">
                          <EyeOff className="h-4 w-4" aria-hidden /> Never
                        </span>
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      <section id="limits" className="mt-16 scroll-mt-28">
        <Reveal>
          <h2 className="flex items-center gap-3 font-display text-4xl font-semibold">
            <ShieldAlert className="h-9 w-9 text-amber-warm" aria-hidden />
            Honest limits
          </h2>
          <p className="mt-3 max-w-3xl text-lg text-ink-soft">
            Privacy tools that oversell get people hurt. Here is what CoverMe
            does not do — stated in the product, not buried in a whitepaper.
          </p>
        </Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {LIMITS.map((limit, i) => (
            <Reveal key={limit.title} delay={i * 0.05}>
              <article className="h-full rounded-[1.75rem] bg-cream p-7 ring-1 ring-line">
                <h3 className="font-display text-2xl font-semibold">{limit.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{limit.body}</p>
              </article>
            </Reveal>
          ))}
          <Reveal delay={0.25}>
            <article className="flex h-full flex-col justify-center rounded-[1.75rem] bg-ink p-7 text-cream">
              <h3 className="font-display text-2xl font-semibold">See it, don&apos;t just read it</h3>
              <p className="mt-2 leading-relaxed text-cream/80">
                The 60-second judge demo walks the whole loop — verified need,
                private donation, milestone release, private receipt — with
                labelled demo data.
              </p>
              <Link
                href="/demo"
                className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-bright"
              >
                Run the demo <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </article>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
