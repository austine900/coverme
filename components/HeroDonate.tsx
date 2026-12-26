"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DEMO_CAMPAIGNS } from "@/lib/data";
import { ngnEstimate } from "@/lib/format";
import { DemoBadge, ProgressRing } from "./ui";

const CIPHER = "a91f·c204·7be3·d58a·09e6·f1c7";

/** Scrambles text while "encrypting", then settles on a cipher string. */
function useScramble(active: boolean, reduce: boolean | null) {
  const [text, setText] = useState(CIPHER);
  useEffect(() => {
    if (!active || reduce) {
      setText(CIPHER);
      return;
    }
    const chars = "0123456789abcdef·";
    const id = window.setInterval(() => {
      setText(
        Array.from({ length: 23 }, (_, i) =>
          i % 5 === 4 ? "·" : chars[Math.floor(Math.random() * 16)],
        ).join(""),
      );
    }, 70);
    const stop = window.setTimeout(() => {
      window.clearInterval(id);
      setText(CIPHER);
    }, 900);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [active, reduce]);
  return text;
}

/**
 * Hero interactive card: drag the slider, watch the amount hide and the
 * public percentage move — the product in five seconds. Pure simulation,
 * labelled as such; nothing is sent anywhere.
 */
export function HeroDonate() {
  const campaign = DEMO_CAMPAIGNS[0];
  const reduce = useReducedMotion();
  const [amount, setAmount] = useState(25);
  const [hidden, setHidden] = useState(false);
  const cipher = useScramble(hidden, reduce);

  const percent = useMemo(
    () => Math.min(100, campaign.percent + (amount / campaign.goalUsdt) * 100),
    [amount, campaign],
  );
  const fill = ((amount - 1) / (250 - 1)) * 100;

  return (
    <div className="relative rounded-[2rem] bg-cream p-6 shadow-[0_30px_70px_-25px_rgb(11_93_72/0.45)] ring-1 ring-line sm:p-8">
      <div className="absolute -right-3 -top-3 rotate-3">
        <DemoBadge className="shadow-md" />
      </div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald">
            Try it — no wallet needed
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold leading-tight">
            {campaign.title}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            {campaign.donorCount} private donors · goal {campaign.goalLabel}
          </p>
        </div>
        <ProgressRing percent={percent} size={104} stroke={10} />
      </div>

      <div className="mt-6 rounded-3xl bg-paper p-5 ring-1 ring-line">
        <label htmlFor="hero-amount" className="text-sm font-semibold text-ink-soft">
          Your private donation
        </label>
        <div className="mt-2 flex min-h-12 items-center justify-between gap-3">
          <AnimatePresence mode="wait" initial={false}>
            {hidden ? (
              <motion.p
                key="cipher"
                initial={{ opacity: 0, filter: "blur(6px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.35 }}
                className="cipher-text break-all font-mono text-lg font-bold sm:text-xl"
                aria-label="Amount hidden"
              >
                {cipher}
              </motion.p>
            ) : (
              <motion.p
                key="plain"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, filter: "blur(6px)" }}
                transition={{ duration: reduce ? 0 : 0.25 }}
                className="font-display text-4xl font-semibold"
              >
                {amount} <span className="text-xl text-ink-soft">USDT</span>
                <span className="ml-2 align-middle text-sm font-normal text-ink-soft">
                  {ngnEstimate(amount)} est.
                </span>
              </motion.p>
            )}
          </AnimatePresence>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
              hidden ? "bg-ink text-cream" : "bg-sand text-ink-soft"
            }`}
          >
            {hidden ? <Lock className="h-3.5 w-3.5" aria-hidden /> : <EyeOff className="h-3.5 w-3.5" aria-hidden />}
            {hidden ? "Hidden" : "Only you see this"}
          </span>
        </div>

        <input
          id="hero-amount"
          type="range"
          min={1}
          max={250}
          step={1}
          value={amount}
          onChange={(e) => {
            setAmount(Number(e.target.value));
            setHidden(false);
          }}
          className="cover-slider mt-4 w-full"
          style={{ ["--fill" as string]: `${fill}%` }}
          aria-describedby="hero-amount-note"
        />
        <div className="mt-2 flex justify-between text-xs font-medium text-ink-soft">
          <span>1 USDT</span>
          <span id="hero-amount-note">Drag — watch the public % move, not your amount</span>
          <span>250 USDT</span>
        </div>

        <button
          onClick={() => setHidden((v) => !v)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-semibold text-cream shadow-lg shadow-emerald/30 transition hover:bg-emerald-deep"
          aria-pressed={hidden}
        >
          <ShieldCheck className="h-5 w-5" aria-hidden />
          {hidden ? "Show my amount again (only to me)" : "Hide my amount"}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-ink-soft">
          {hidden
            ? "Anonymous participation via a Flap Launcher: no amount in the UI or events, only a commitment receipt. Honest limit: the BNB tx value is visible on the explorer."
            : "Simulation: on CoverMe your amount never appears in the campaign UI or donor list — participation is anonymous via the Flap Launcher."}
        </p>
      </div>

      <Link
        href={`/campaign/${campaign.id}`}
        className="mt-5 inline-flex items-center gap-2 font-semibold text-emerald-deep transition hover:gap-3"
      >
        Open this demo campaign <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}
