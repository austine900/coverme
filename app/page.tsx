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
    body: "Today money sits with one person. CoverMe holds it in the Launcher until deadline payout to the beneficiary — milestones show the spending plan, they do not gate payout.",
  },
];

const STEPS = [
  {
    icon: BadgeCheck,
    title: "1 · A live campaign",
    body: "Create and go live immediately — no approval, no verifier, no documents to submit. Milestones publish the spending plan.",
  },
  {
    icon: Lock,
    title: "2 · Private giving",
    body: "Each campaign is a Flap Pool Launch Launcher. Donors participate anonymously — no amount in the UI or events, only a commitment receipt. Progress shows as a percentage.",
  },
  {
    icon: Building2,
    title: "3 · Public proof",
    body: "At target, launch: 45% beneficiary payout, 55% pool seed. Deadline below target: launch if floor met, else direct payout of all raised. Beneficiary keeps it — no refunds.",
  },
];

const FAQ = [
  {
    q: "Is the amount really hidden?",
    a: "In the campaign UI and contract events, yes: anonymous participation via the Flap Launcher, no donor list, no amounts, progress as %. Honest limit: on the Flap BNB rail the transaction value, address and timing are visible on the explorer. Zama FHE is a supporting amount-privacy layer, not the Flap rail itself. See the privacy page.",
  },
  {
    q: "Is there approval or verification?",
    a: "No. Campaigns go live immediately, no verifier gate. Milestones are a public spending plan (display only). Donors judge the organizer themselves — we state that trust plainly.",
  },
  {
    q: "What if the goal is missed?",
    a: "Beneficiary is paid whatever was raised at the deadline. If the Flap creation floor is met it launches (45% payout / 55% pool); below floor, all raised pays out directly. No donor refunds.",
  },
  {
    q: "Why BNB Chain, Flap and Zama?",
    a: "Flap's programmable token-launch infrastructure is the fundraising rail: each campaign is a Flap Pool Launch Launcher — a private raise with anonymous participation that launches a support token when the target is met, with the raise split between beneficiary payout and pool seed. Zama FHE is the supporting amount-privacy layer, so totals and milestone checks stay computable while encrypted. BSC testnet for the hackathon.",
  },
  {
    q: "Can Nigerians actually use this?",
    a: "That's the point. Major platforms don't support payouts in many countries, so families route money through a relative abroad. CoverMe is wallet-native: no foreign intermediary holding the money. Honest limit: there's no card/bank on-ramp in the MVP, so donors need stablecoins for now.",
  },
  {
    q: "Is this real money right now?",
    a: "No. BSC testnet only, demo campaign stories. The Flap factory and demo Launcher are live on testnet, so a contribution sends test tBNB — never real money.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <svg className="pointer-events-none absolute inset-x-0 top-10 mx-auto hidden h-72 w-full max-w-6xl text-emerald/25 md:block" viewBox="0 0 1000 300" fill="none" aria-hidden>
          {[40,80,120,160].map((y)=>(<g key={y}><path d={`M0 ${y} Q 300 190 500 190`} stroke="currentColor"/><path d={`M1000 ${y} Q 700 190 500 190`} stroke="currentColor"/></g>))}
        </svg>
        {[{c:"left-[6%] top-24 bg-ink",i:"♥"},{c:"left-[13%] top-44 bg-emerald",i:"✦"},{c:"left-[18%] top-64 bg-amber-warm",i:"✓"},{c:"right-[6%] top-24 bg-[#c2410c]",i:"♥"},{c:"right-[13%] top-44 bg-cream ring-1 ring-line text-emerald-deep",i:"✦"},{c:"right-[18%] top-64 bg-emerald-deep",i:"✓"}].map((o)=>(
          <span key={o.c} aria-hidden className={`absolute z-10 hidden h-11 w-11 items-center justify-center rounded-full text-cream shadow-lg md:flex ${o.c}`}>{o.i}</span>))}
        <div className="relative mx-auto max-w-4xl px-4 pb-14 pt-16 text-center sm:px-6 lg:pt-20">
          <Reveal><p className="eyebrow"><Sparkles className="h-3.5 w-3.5" aria-hidden /> Private crowdfunding on BNB Chain</p></Reveal>
          <Reveal delay={0.06}><h1 className="mt-6 font-display text-[3.2rem] font-semibold leading-[1.02] tracking-tight sm:text-7xl">Private giving.<span className="block">Public proof.</span></h1></Reveal>
          <Reveal delay={0.12}><p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">Start a campaign that goes live immediately. Donors give privately, progress stays verifiable, and the beneficiary receives whatever was raised at the deadline.</p></Reveal>
          <Reveal delay={0.18}><div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/create" className="inline-flex items-center gap-2 rounded-full bg-emerald px-7 py-3.5 font-semibold text-cream shadow-xl shadow-emerald/25 transition hover:bg-emerald-deep">Start a campaign <ArrowRight className="h-5 w-5" aria-hidden /></Link>
            <Link href="/demo" className="inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 font-semibold ring-1 ring-line transition hover:bg-sand"><PlayCircle className="h-5 w-5 text-emerald" aria-hidden /> 60-second demo</Link>
          </div></Reveal>
          <div className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-semibold text-ink-soft" aria-label="Campaign categories">
            {["Medical","School","Community","Emergency","Family"].map((c)=>(<span key={c}>{c}</span>))}
          </div>
        </div>
      </section>

      {/* ---------- Interactive donation card ---------- */}
      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <Reveal><div className="text-center"><p className="eyebrow">Try it</p>
        <h2 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">Drag the amount.<span className="block">Watch only the % move.</span></h2></div></Reveal>
        <Reveal delay={0.1}><div className="mt-10"><HeroDonate /></div></Reveal>
      </section>

      {/* ---------- Pain ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
        <Reveal>
          <p className="eyebrow">
            Why crowdfunding breaks here
          </p>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Help shouldn&apos;t cost you your privacy.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
            The big platforms don&apos;t pay out to Nigeria, publish every donor
            and amount by default, and hand the lump sum to one organizer.
            Putting that on a blockchain without privacy would make it worse —
            permanent, and public forever.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PAIN.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <article className="card-soft h-full p-7 text-left transition hover:-translate-y-1 hover:shadow-[0_20px_45px_-22px_rgb(22_33_28/0.4)]">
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
      <section className="py-16 text-center lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="eyebrow">How CoverMe works</p>
            <h2 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Live immediately. Private giving. Deadline payout.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <article className="card-soft h-full p-7 text-left">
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

      {/* ---------- Spending plan (milestones) ---------- */}
      <section className="mx-auto grid max-w-7xl items-start gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
        <div className="lg:sticky lg:top-28">
          <Reveal>
            <p className="eyebrow">Spending plan (milestones)</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Nobody holds the lump sum. Not even us.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">
              Milestones are transparency, not tranches: deposit, surgery, discharge as a public plan. They never gate payout. At deadline beneficiary receives whatever was raised — launch split if floor met, direct payout if not.
            </p>
            <ul className="mt-6 space-y-3 text-[15px] font-medium">
              {[
                "Live immediately — no approval or verifier",
                "Milestones display only, never a payout gate",
                "Deadline payout whatever raised, goal met or not",
                "No donor refunds — stated before you give",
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
      <section className="py-16 text-center lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Demo campaigns</p>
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

      {/* ---------- Why BNB / Flap ---------- */}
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
                into a worse GoFundMe. With Flap launch infrastructure, the chain proves progress, payout and launch — while the people stay private.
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
                  title: "Zama FHE (supporting)",
                  body: "Supporting amount-privacy layer: totals computable while encrypted. The Flap Launcher is the fundraising rail.",
                },
                {
                  icon: ShieldCheck,
                  title: "Flap Pool Launch",
                  body: "Each campaign is a Flap Launcher: private fundraising with anonymous participation, launching a support token at target. Raise splits beneficiary payout / pool seed; donors claim support tokens.",
                },
                {
                  icon: EyeOff,
                  title: "Honest limits",
                  body: "Addresses/timing public onchain. No approval means organizer trust. We state both, in the app.",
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
              Start a campaign in minutes — live immediately, or run the 60-second demo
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
