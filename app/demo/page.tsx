"use client";

import Link from "next/link";
import { ArrowRight, Check, ExternalLink, EyeOff, FlaskConical, LayoutDashboard, PlusCircle, ReceiptText, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { BSC_TESTNET } from "@/lib/abi";
import { FLAP_FACTORY, FLAP_LAUNCHER, coverMeLauncherAbi } from "@/lib/flap";
import { SeesVsHidden } from "@/components/SeesVsHidden";
import { DemoBadge, ProgressRing } from "@/components/ui";

const LAUNCHER_TX = "0xe6eab9012c02df9389dffabf6bee0274eb38ce5d51ac3b45bc9115d7fc34496a";
const CONTRIBUTE_TX = "0x09c11060970813309d024b8c75abf34ce02c5709a2794165ca052d1b711b37bc";
const STEPS = ["Create", "Donate", "Dashboard"] as const;

export default function DemoPage() {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("Help Funke get her surgery");
  const [amount, setAmount] = useState(25);
  const [chain, setChain] = useState<{ progressBps: number; donorCount: number; launched: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { createPublicClient, http } = await import("viem");
        const client = createPublicClient({ transport: http(BSC_TESTNET.rpcUrl) });
        const base = { address: FLAP_LAUNCHER as `0x${string}`, abi: coverMeLauncherAbi } as const;
        const [progress, donors, launched] = await Promise.all([
          client.readContract({ ...base, functionName: "progressBps" }),
          client.readContract({ ...base, functionName: "donorCount" }),
          client.readContract({ ...base, functionName: "launched" }),
        ]);
        if (!cancelled) setChain({ progressBps: Number(progress), donorCount: Number(donors), launched: Boolean(launched) });
      } catch { /* proof links below still verify live state */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const percent = step === 2 ? 74 : 72;
  const donors = step === 2 ? 215 : 214;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      {/* One line + live links */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-deep">
            <FlaskConical className="h-4 w-4" aria-hidden /> Judge demo · wallet optional
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">Private giving. Public proof.</h1>
          <p className="mt-1 text-ink-soft">Create → donate anonymously → dashboard. About 60 seconds.</p>
        </div>
        <nav className="flex gap-2 text-sm font-semibold" aria-label="Live links">
          <Link className="rounded-full bg-paper px-4 py-2 ring-1 ring-line hover:bg-sand" href="/campaigns">Live app</Link>
          <a className="rounded-full bg-paper px-4 py-2 ring-1 ring-line hover:bg-sand" href="https://github.com/austine900/coverme" target="_blank" rel="noreferrer">Code</a>
          <a className="rounded-full bg-paper px-4 py-2 ring-1 ring-line hover:bg-sand" href={`https://testnet.bscscan.com/address/${FLAP_LAUNCHER}`} target="_blank" rel="noreferrer">Launcher</a>
        </nav>
      </div>

      {/* Demo — first screen, one action per step */}
      <section className="mt-6 rounded-[2rem] bg-cream p-5 ring-1 ring-line sm:p-7" aria-label="Guided demo">
        <ol className="flex gap-2" aria-label="Demo steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex-1">
              <button onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
                className={`flex w-full items-center justify-center gap-2 rounded-full px-3 py-2.5 text-sm font-bold transition ${i === step ? "bg-ink text-cream" : i < step ? "bg-mint text-emerald-deep" : "bg-paper text-ink-soft ring-1 ring-line"}`}>
                {i < step ? <Check className="h-4 w-4" aria-hidden /> : <span>{i + 1}</span>} {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-6 min-h-[19rem]">
          {step === 0 && (
            <div>
              <div className="flex items-center gap-3"><DemoBadge /><span className="text-sm font-bold text-emerald-deep">Live immediately — no approval</span></div>
              <label className="mt-5 block text-sm font-bold" htmlFor="demo-title">Campaign title</label>
              <input id="demo-title" value={title} onChange={(e) => setTitle(e.target.value)}
                className="mt-2 w-full rounded-2xl bg-paper px-4 py-3 text-lg ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-emerald" />
              <p className="mt-3 text-ink-soft">Goal ₦2,400,000 · beneficiary Funke A. · paid whatever is raised at deadline, goal met or not. No donor refunds.</p>
              <button onClick={() => setStep(1)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-semibold text-cream hover:bg-emerald-deep">
                <PlusCircle className="h-5 w-5" aria-hidden /> Create campaign
              </button>
              <Link href="/create" className="ml-3 font-semibold text-emerald-deep underline">Use the real create flow</Link>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl font-semibold">{title || "Your campaign"}</h2>
              <p className="mt-1 flex items-center gap-2 text-ink-soft"><EyeOff className="h-4 w-4 text-emerald" aria-hidden /> Public sees {percent}% · {donors} donors. Never who gave, or how much.</p>
              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Donation amount (simulated)">
                {[5, 25, 100].map((v) => (
                  <button key={v} onClick={() => setAmount(v)} aria-pressed={amount === v}
                    className={`rounded-full px-5 py-2.5 font-bold ${amount === v ? "bg-ink text-cream" : "bg-paper ring-1 ring-line"}`}>${v}</button>
                ))}
              </div>
              <button onClick={() => setStep(2)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-semibold text-cream hover:bg-emerald-deep">
                Donate ${amount} anonymously (simulated) <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              <p className="mt-3 text-sm text-ink-soft">Wallet optional here. Live test-tBNB donation: <Link className="font-semibold text-emerald-deep underline" href="/campaign/funke-surgery">campaign page</Link>.</p>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-wrap items-center gap-7">
              <ProgressRing percent={percent} size={132} />
              <div className="min-w-64 flex-1">
                <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><LayoutDashboard className="h-6 w-6 text-emerald" aria-hidden /> Dashboard</h2>
                <p className="mt-2 leading-relaxed"><strong>{donors} private donors</strong> · goal ₦2,400,000 · 11 days left.<br />
                Your ${amount} gift moved only the percentage. <span className="inline-flex items-center gap-1 font-semibold"><ReceiptText className="h-4 w-4" aria-hidden /> Private receipt is yours to share.</span><br />
                At deadline the beneficiary is paid whatever was raised.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/dashboard" className="rounded-full bg-emerald px-6 py-3 font-semibold text-cream hover:bg-emerald-deep">Open real dashboard</Link>
                  <button onClick={() => setStep(0)} className="inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3 font-semibold ring-1 ring-line hover:bg-sand">
                    <RotateCcw className="h-4 w-4" aria-hidden /> Run again
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Live proof strip */}
      <section className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-3xl bg-ink px-5 py-4 text-sm text-cream" aria-label="Live onchain proof">
        <strong className="text-amber-warm">Live proof · BSC testnet</strong>
        <span>Launcher {FLAP_LAUNCHER.slice(0, 6)}…{FLAP_LAUNCHER.slice(-4)}</span>
        <span>{chain ? `${(chain.progressBps / 100).toFixed(2)}% of 2.8 tBNB target · ${chain.donorCount} donor${chain.donorCount === 1 ? "" : "s"} · ${chain.launched ? "launched" : "not launched yet"}` : "0.01 / 2.8 tBNB contributed · launch pending accumulation"}</span>
        <a className="inline-flex items-center gap-1 font-semibold underline" href={`https://testnet.bscscan.com/tx/${LAUNCHER_TX}`} target="_blank" rel="noreferrer">Launcher tx <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
        <a className="inline-flex items-center gap-1 font-semibold underline" href={`https://testnet.bscscan.com/tx/${CONTRIBUTE_TX}`} target="_blank" rel="noreferrer">Contribute tx <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
        <a className="inline-flex items-center gap-1 font-semibold underline" href={`https://testnet.bscscan.com/address/${FLAP_FACTORY}`} target="_blank" rel="noreferrer">Factory <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
      </section>

      {/* Below the fold */}
      <section className="mt-14">
        <h2 className="font-display text-3xl font-semibold">How the Flap launch works</h2>
        <div className="mt-4 grid gap-4 text-[15px] leading-relaxed sm:grid-cols-3">
          <p className="rounded-3xl bg-cream p-5 ring-1 ring-line"><strong>1. Raise privately.</strong><br />Donations go to a Flap Pool Launch Launcher. Participation is anonymous in the UI and events; honest limit — BNB tx value is visible on the explorer.</p>
          <p className="rounded-3xl bg-cream p-5 ring-1 ring-line"><strong>2. Launch or settle.</strong><br />At deadline, if the Flap creation floor is met the support token launches (45% beneficiary payout / 55% pool seed, donors claim support). Below floor, everything raised pays the beneficiary directly.</p>
          <p className="rounded-3xl bg-cream p-5 ring-1 ring-line"><strong>3. Paid whatever raised.</strong><br />No approval gate, no donor refunds, milestones are a public spending plan — display only, never a payout gate.</p>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-5 font-display text-3xl font-semibold">The privacy split</h2>
        <SeesVsHidden />
      </section>

      <section className="mt-12">
        <h2 className="font-display text-3xl font-semibold">FAQ</h2>
        <div className="mt-4 space-y-3">
          {[
            ["Is the demo real money?", "No. The 3-step demo above is simulated and labelled. The proof strip is real BSC testnet (test tBNB only)."],
            ["Do donors get a coin?", "Only if the campaign reaches the Flap floor and launches: donors claim a support token as a receipt of giving. No investment promise. Below floor there is no token — the beneficiary is simply paid."],
            ["What if the goal is missed?", "The beneficiary still receives whatever was raised at the deadline. There are no donor refunds and no approval step."],
          ].map(([q, a]) => (
            <details key={q} className="rounded-3xl bg-cream p-5 ring-1 ring-line">
              <summary className="cursor-pointer font-display text-lg font-semibold">{q}</summary>
              <p className="mt-2 leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
