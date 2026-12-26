import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  EyeOff,
  HandCoins,
  Landmark,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { DEMO_CAMPAIGNS } from "@/lib/data";
import { CampaignCard } from "@/components/CampaignCard";
import { HeroDonate } from "@/components/HeroDonate";
import { MilestoneTimeline } from "@/components/MilestoneTimeline";
import { SeesVsHidden } from "@/components/SeesVsHidden";
import { Reveal } from "@/components/ui";

const PAIN = [
  {
    icon: EyeOff,
    title: "Public money invites pressure",
    body: "When the whole street can see the total, demands scale to the visible money. A patient raising for surgery shouldn't have to broadcast their finances to get help.",
  },
  {
    icon: Users,
    title: "Visible amounts shame small givers",
    body: "₦2,000 next to ₦500,000 on a public list feels like nothing — so people give nothing. And the relative abroad who gives big gets family-wide requests.",
  },
  {
    icon: Landmark,
    title: "The organizer holds the lump sum",
    body: "Today the money sits with one person, and trust is a promise. CoverMe escrows it and releases in verified milestones — often straight to the hospital or school.",
  },
];

const STEPS = [
  {
    icon: BadgeCheck,
    title: "1 · A verified need",
    body: "The organizer submits evidence privately. A verifier checks it and the campaign gets a badge — the public sees the badge, never the documents.",
  },
  {
    icon: Lock,
    title: "2 · Private giving",
    body: "Donations are encrypted in the donor's browser with Zama FHE and added to an encrypted total on BNB Chain. Progress shows as a percentage. Amounts never appear.",
  },
  {
    icon: Building2,
    title: "3 · Public proof",
    body: "Milestone thresholds are checked on ciphertext. When one is met and proof of spend is verified, escrow pays the institution directly. Missed goal? Donors are refunded.",
  },
];

const FAQ = [
  {
    q: "Is the amount really hidden?",
    a: "Yes — that's the core of the design. The amount is encrypted in your browser with Zama FHE (fully homomorphic encryption) and the contract adds ciphertexts together without decrypting them. The public percentage and donor count are derived without exposing who gave what. Honest limit: wallet addresses and transaction timing are still public onchain, as on any chain. See the privacy page.",
  },
  {
    q: "Who verifies campaigns and milestones?",
    a: "In the MVP, a named verifier (platform/community) checks evidence privately before a campaign lists and before each milestone releases. The roadmap is institution attestation — hospitals and schools confirming directly. Verifier trust is reduced by escrow and proof hashes, not eliminated, and we say so plainly.",
  },
  {
    q: "What if the goal is missed?",
    a: "You choose when you donate: automatic refund, or release what was raised anyway (medical needs are often urgent even when partial). Community campaigns default to refund. The choice is recorded with your donation.",
  },
  {
    q: "Why BNB Chain, Flap and Zama?",
    a: "Flap's programmable token-launch infrastructure is the fundraising rail: each campaign is a Flap Pool Launch Launcher — a private raise with anonymous participation that launches a support token when the target is met, with the raise split between milestone escrow and pool seed. Zama FHE is the supporting amount-privacy layer, so totals and milestone checks stay computable while encrypted. BSC testnet for the hackathon.",
  },
  {
    q: "Can Nigerians actually use this?",
    a: "That's the point. Major crowdfunding platforms don't support Nigerian creators or payouts, so families route money through a relative abroad. CoverMe is wallet-native: no foreign intermediary holding the money. Honest limit: there's no card/bank on-ramp in the MVP, so donors need stablecoins for now.",
  },
  {
    q: "Is this real money right now?",
    a: "No. This build runs on BSC testnet with clearly-labelled demo campaigns. When no contract address is configured, donations are local simulations and the UI says so. Nothing here is a real campaign or real funds.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="grain relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              "radial-gradient(60rem 34rem at 85% -10%, rgb(232 163 61 / 0.22), transparent 60%), radial-gradient(50rem 30rem at -10% 20%, rgb(14 122 95 / 0.16), transparent 60%)",
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-28 lg:pt-20">
          <div>
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-1.5 text-sm font-semibold text-emerald-deep ring-1 ring-line">
                <Sparkles className="h-4 w-4 text-amber-warm" aria-hidden />
                BNB Chain Privacy Hackathon · Flap track
              </p>
            </Reveal>
            <Reveal delay={0.06}>
              <h1 className="mt-6 font-display text-[3.4rem] font-semibold leading-[0.98] tracking-tight sm:text-7xl lg:text-[5.2rem]">
                Private giving.
                <span className="block italic text-emerald-deep">Public proof.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
                Raise for surgery, school, or your street — without exposing who
                gave what, or how much was raised. Donors stay private.
                Milestones stay verifiable. Escrow pays the hospital, not a
                middleman.
              </p>
            </Reveal>
            <Reveal delay={0.18}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald px-7 py-3.5 text-lg font-semibold text-cream shadow-xl shadow-emerald/30 transition hover:bg-emerald-deep"
                >
                  Start a campaign <ArrowRight className="h-5 w-5" aria-hidden />
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 text-lg font-semibold text-ink ring-1 ring-line transition hover:bg-sand"
                >
                  <PlayCircle className="h-5 w-5 text-emerald" aria-hidden />
                  60-second judge demo
                </Link>
              </div>
            </Reveal>
            <Reveal delay={0.24}>
              <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-soft">
                {["BSC testnet (chain 97)", "Flap Pool Launch Launcher", "Private fundraising, anonymous participation", "Zama FHE amount privacy", "No donor leaderboard, ever"].map(
                  (item) => (
                    <li key={item} className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald" aria-hidden />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </Reveal>
          </div>
          <Reveal delay={0.15}>
            <HeroDonate />
          </Reveal>
        </div>
      </section>

      {/* ---------- Pain ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-widest text-emerald">
            Why crowdfunding breaks here
          </p>
          <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Help shouldn&apos;t cost you your privacy.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
            The big platforms don&apos;t pay out to Nigeria, publish every donor
            and amount by default, and hand the lump sum to one organizer.
            Putting that on a blockchain without privacy would make it worse —
            permanent, and public forever.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PAIN.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <article className="h-full rounded-[1.75rem] bg-cream p-7 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[0_20px_45px_-22px_rgb(22_33_28/0.4)]">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-soft text-[#7a4a12]">
                  <p.icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className="mt-5 font-display text-2xl font-semibold leading-snug">{p.title}</h3>
                <p className="mt-2.5 leading-relaxed text-ink-soft">{p.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="bg-sand/60 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-widest text-emerald">How CoverMe works</p>
            <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Verified need. Encrypted money. Escrowed milestones.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <article className="h-full rounded-[1.75rem] bg-cream p-7 ring-1 ring-line">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-emerald-deep">
                    <s.icon className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-semibold">{s.title}</h3>
                  <p className="mt-2.5 leading-relaxed text-ink-soft">{s.body}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <div className="mt-14">
            <Reveal>
              <h3 className="font-display text-3xl font-semibold">What the world sees — and what it never will</h3>
            </Reveal>
            <div className="mt-6">
              <SeesVsHidden />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Milestone escrow ---------- */}
      <section className="mx-auto grid max-w-7xl items-start gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
        <div className="lg:sticky lg:top-28">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-widest text-emerald">Milestone escrow</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Nobody holds the lump sum. Not even us.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">
              Funds sit in escrow and release in tranches as milestones are
              verified — deposit, surgery, discharge. Where possible the money
              goes directly to the hospital or school. The threshold check runs
              on the encrypted total, so releasing a milestone never reveals it.
            </p>
            <ul className="mt-6 space-y-3 text-[15px] font-medium">
              {[
                "Direct-to-institution payout where possible",
                "Proof-of-spend hash anchored for every release",
                "Refund-if-missed, chosen by each donor upfront",
                "Verifier can freeze a disputed campaign",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/privacy"
              className="mt-8 inline-flex items-center gap-2 font-semibold text-emerald-deep transition hover:gap-3"
            >
              Read how the privacy actually works <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <MilestoneTimeline milestones={DEMO_CAMPAIGNS[0].milestones} percent={DEMO_CAMPAIGNS[0].percent} />
          <p className="mt-4 text-sm text-ink-soft">
            Example milestones from the labelled demo campaign above.
          </p>
        </Reveal>
      </section>

      {/* ---------- Demo campaigns ---------- */}
      <section className="bg-sand/60 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-emerald">Demo campaigns</p>
                <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
                  Three stories, zero exposed donors.
                </h2>
                <p className="mt-3 max-w-2xl text-lg text-ink-soft">
                  Labelled demos with seeded progress — not real people or real
                  money. Notice what&apos;s missing: amounts, donor names, a
                  leaderboard.
                </p>
              </div>
              <Link
                href="/campaigns"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep"
              >
                Explore all <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {DEMO_CAMPAIGNS.map((c, i) => (
              <Reveal key={c.id} delay={i * 0.08} className="h-full">
                <CampaignCard campaign={c} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Why BNB / Zama ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grain relative overflow-hidden rounded-[2.5rem] bg-emerald-deep px-6 py-12 text-cream sm:px-12 lg:px-16">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden
            style={{
              background:
                "radial-gradient(40rem 22rem at 90% 0%, rgb(232 163 61 / 0.35), transparent 60%)",
            }}
          />
          <div className="relative grid gap-10 lg:grid-cols-2">
            <Reveal>
              <h2 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
                Public settlement.
                <span className="block italic text-amber-warm">Private books.</span>
              </h2>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-cream/85">
                Crowdfunding is the rare case where both sides want privacy and
                proof at the same time. Remove the privacy and CoverMe collapses
                into a worse GoFundMe. With Flap launch infrastructure + FHE privacy, the chain proves the goal,
                the milestones and the spend — while the people stay private.
              </p>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: HandCoins,
                  title: "BNB Chain",
                  body: "Cheap stablecoin settlement for local + diaspora giving, no foreign relative holding the money.",
                },
                {
                  icon: Lock,
                  title: "Zama FHE",
                  body: "Totals and milestone thresholds computed on encrypted donations. Decrypt the %, never the person.",
                },
                {
                  icon: ShieldCheck,
                  title: "Flap Pool Launch",
                  body: "Each campaign is a Flap Launcher: private fundraising with anonymous participation, launching a support token at target. Raise splits milestone escrow / pool seed; donors claim support tokens.",
                },
                {
                  icon: EyeOff,
                  title: "Honest limits",
                  body: "Addresses and timing are public onchain. Verifier trust remains. We state both, in the app.",
                },
              ].map((f, i) => (
                <Reveal key={f.title} delay={i * 0.07}>
                  <article className="h-full rounded-3xl bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur-sm">
                    <f.icon className="h-7 w-7 text-amber-warm" aria-hidden />
                    <h3 className="mt-3 font-display text-xl font-semibold">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-cream/80">{f.body}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:pb-28">
        <Reveal>
          <h2 className="text-center font-display text-4xl font-semibold sm:text-5xl">
            Questions, answered straight
          </h2>
        </Reveal>
        <div className="mt-10 space-y-3">
          {FAQ.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.04}>
              <details className="group rounded-3xl bg-cream ring-1 ring-line open:shadow-[0_16px_40px_-24px_rgb(22_33_28/0.4)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 font-display text-xl font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-emerald transition group-open:rotate-180" aria-hidden />
                </summary>
                <p className="px-6 pb-6 leading-relaxed text-ink-soft">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-16 rounded-[2.5rem] bg-ink px-6 py-12 text-center text-cream sm:px-12">
            <h2 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Someone you love needs help.
              <span className="block italic text-amber-warm">Cover them — privately.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-cream/75">
              Start a verified campaign in minutes, or run the 60-second demo
              first. No wallet needed to look around.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 rounded-full bg-emerald px-7 py-3.5 text-lg font-semibold text-cream transition hover:bg-emerald-bright"
              >
                Start a campaign <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-7 py-3.5 text-lg font-semibold ring-1 ring-white/25 transition hover:bg-white/20"
              >
                <PlayCircle className="h-5 w-5" aria-hidden /> Judge demo
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
