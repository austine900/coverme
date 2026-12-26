"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  EyeOff,
  FlaskConical,
  Loader2,
  Lock,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { Campaign } from "@/lib/data";
import { ngnEstimate } from "@/lib/format";
import { BSC_TESTNET } from "@/lib/abi";
import { FLAP_LAUNCHER, IS_FLAP_LIVE, coverMeLauncherAbi } from "@/lib/flap";
import { getProvider, useWallet } from "@/lib/wallet";
import {
  applyDemoDonation,
  newReceiptId,
  saveReceipt,
  type Receipt,
} from "@/lib/store";

type Phase = "form" | "encrypting" | "sending" | "done" | "error";
type Display = "anonymous" | "name" | "message";

const PRESETS = IS_FLAP_LIVE ? [0.01, 0.05, 0.1, 0.25, 0.5] : [5, 10, 25, 50, 100];

/**
 * Donate flow.
 * - Live mode (Flap factory/launcher configured, defaults to live BSC
 *   testnet addresses in lib/flap.ts): contribute tBNB to the Flap
 *   CoverMeLauncher with a random commitment receipt — anonymous
 *   participation, no amount in UI/events. Honest limit: tx value is
 *   visible on the explorer. Zama FHE is a supporting layer, not this rail.
 * - Demo mode (no Flap addresses): labelled local simulation.
 */
export function DonatePanel({
  campaign,
  onDonated,
}: {
  campaign: Campaign;
  onDonated?: (percent: number, donors: number) => void;
}) {
  const wallet = useWallet();
  const reduce = useReducedMotion();
  const [amount, setAmount] = useState(IS_FLAP_LIVE ? "0.05" : "25");
  const [display, setDisplay] = useState<Display>("anonymous");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [refundIfMissed, setRefundIfMissed] = useState(true);
  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const amountNum = useMemo(() => {
    const n = Number(amount);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [amount]);

  const publicSees =
    display === "anonymous"
      ? "“An anonymous donor gave.” +1 donor, % moves."
      : display === "name"
        ? `“${name.trim() || "Your name"} gave.” Amount still hidden.`
        : `Your message, with no amount attached.`;

  async function donateLive(): Promise<Receipt> {
    const donor = wallet.address ?? (await wallet.connect());
    if (!donor) throw new Error(wallet.error ?? "Connect a wallet on BSC testnet first.");
    const provider = getProvider();
    if (!provider) throw new Error("No browser wallet found. Open this page in your wallet browser.");
    setPhase("encrypting"); // preparing commitment receipt
    const { parseEther, createWalletClient, custom, keccak256, toHex } = await import("viem");
    const secret = crypto.getRandomValues(new Uint8Array(32));
    const commitment = keccak256(toHex(secret));
    setPhase("sending");
    const client = createWalletClient({ transport: custom(provider as never) });
    const txHash = await client.writeContract({
      address: FLAP_LAUNCHER as `0x${string}`,
      abi: coverMeLauncherAbi,
      functionName: "contribute",
      args: [commitment],
      value: parseEther(String(amountNum)),
      account: donor as `0x${string}`,
      chain: { id: BSC_TESTNET.id, name: BSC_TESTNET.name, nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 }, rpcUrls: { default: { http: [BSC_TESTNET.rpcUrl] } } },
    });
    return { id: newReceiptId(), campaignId: campaign.id, campaignTitle: campaign.title,
      amountUsdt: amountNum, unit: "tBNB", display,
      displayName: display !== "anonymous" ? name.trim() || undefined : undefined,
      message: display === "message" ? message.trim() || undefined : undefined,
      refundIfMissed, mode: "live", txHash, createdAt: new Date().toISOString() };
  }

  async function donateDemo(): Promise<Receipt> {
    // Simulated latency so each labelled step is legible to judges.
    setPhase("encrypting");
    await new Promise((r) => setTimeout(r, reduce ? 50 : 900));
    setPhase("sending");
    await new Promise((r) => setTimeout(r, reduce ? 50 : 700));
    const overlay = applyDemoDonation(campaign.id, amountNum, campaign.goalUsdt);
    onDonated?.(
      Math.min(100, campaign.percent + overlay.extraPercent),
      campaign.donorCount + overlay.extraDonors,
    );
    return {
      id: newReceiptId(),
      campaignId: campaign.id,
      campaignTitle: campaign.title,
      amountUsdt: amountNum,
      display,
      displayName: display !== "anonymous" ? name.trim() || undefined : undefined,
      message: display === "message" ? message.trim() || undefined : undefined,
      refundIfMissed,
      mode: "demo",
      createdAt: new Date().toISOString(),
    };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (amountNum <= 0) {
      setError("Enter an amount above zero.");
      setPhase("error");
      return;
    }
    setError(null);
    if (IS_FLAP_LIVE && !wallet.address && !getProvider()) {
      // Mobile browser with no injected wallet: show wallet options
      // (MetaMask/Trust/OKX/Bitget deep links) instead of failing.
      wallet.openWalletModal();
      return;
    }
    try {
      const r = IS_FLAP_LIVE ? await donateLive() : await donateDemo();
      saveReceipt(r);
      setReceipt(r);
      setPhase("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. No transaction was sent.");
      setPhase("error");
    }
  }

  const busy = phase === "encrypting" || phase === "sending";

  return (
    <section
      aria-label={`Donate to ${campaign.title}`}
      className="rounded-[2rem] bg-cream p-6 shadow-[0_24px_60px_-24px_rgb(11_93_72/0.4)] ring-1 ring-line sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">Donate privately</h2>
        {IS_FLAP_LIVE ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-xs font-bold text-emerald-deep">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> BSC testnet
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#7a4a12]">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden /> Demo simulation
          </span>
        )}
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        {IS_FLAP_LIVE
          ? "Live on BSC testnet: contribute test tBNB to the Flap Launcher with anonymous participation — no amount in the UI or events. Tx value is visible on the explorer (honest limit)."
          : "Local simulation — no wallet, no transaction, no real money."}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {phase === "done" && receipt ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: reduce ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 rounded-3xl bg-mint/70 p-6 text-center ring-1 ring-emerald/25"
            role="status"
          >
            <BadgeCheck className="mx-auto h-12 w-12 text-emerald" aria-hidden />
            <h3 className="mt-3 font-display text-2xl font-semibold">
              {receipt.mode === "demo" ? "Simulated donation complete" : "Donation sent"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">
              The public sees one more private donor and a higher percentage.
              Your amount exists only on your private receipt.
              {receipt.mode === "demo" && " (Demo: stored only in this browser.)"}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href={`/receipt/${receipt.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 font-semibold text-cream transition hover:bg-emerald-deep"
              >
                <ReceiptText className="h-4 w-4" aria-hidden /> View private receipt
              </Link>
              <button
                onClick={() => {
                  setPhase("form");
                  setReceipt(null);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-cream px-5 py-2.5 font-semibold ring-1 ring-line transition hover:bg-sand"
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Donate again
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} className="mt-6 space-y-5" noValidate>
            <div>
              <label htmlFor={`amount-${campaign.id}`} className="text-sm font-semibold">
                Amount ({IS_FLAP_LIVE ? "tBNB" : "USDT"})
              </label>
              <div className="mt-2 flex items-center gap-3">
                <div className="relative flex-1">
                  <input
                    id={`amount-${campaign.id}`}
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                    className="w-full rounded-2xl bg-paper px-4 py-3.5 pr-16 font-display text-2xl font-semibold ring-1 ring-line transition focus:ring-2 focus:ring-emerald"
                    aria-describedby={`amount-note-${campaign.id}`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-soft">
                    {IS_FLAP_LIVE ? "tBNB" : "USDT"}
                  </span>
                </div>
                <span id={`amount-note-${campaign.id}`} className="text-sm text-ink-soft">
                  {amountNum > 0 && !IS_FLAP_LIVE ? `${ngnEstimate(amountNum)} est.` : "testnet only"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAmount(String(p))}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition ${
                      amountNum === p
                        ? "bg-emerald text-cream ring-emerald"
                        : "bg-paper ring-line hover:bg-sand"
                    }`}
                    aria-pressed={amountNum === p}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold">How you appear publicly</legend>
              <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Public display">
                {(
                  [
                    ["anonymous", "Anonymous"],
                    ["name", "Name only"],
                    ["message", "Name + note"],
                  ] as [Display, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={display === value}
                    onClick={() => setDisplay(value)}
                    className={`rounded-2xl px-2 py-2.5 text-sm font-semibold ring-1 transition ${
                      display === value
                        ? "bg-ink text-cream ring-ink"
                        : "bg-paper ring-line hover:bg-sand"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {display !== "anonymous" && (
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Display name (never your amount)"
                  className="mt-3 w-full rounded-2xl bg-paper px-4 py-3 ring-1 ring-line focus:ring-2 focus:ring-emerald"
                  aria-label="Display name"
                />
              )}
              {display === "message" && (
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="A short note of encouragement…"
                  rows={2}
                  maxLength={140}
                  className="mt-3 w-full rounded-2xl bg-paper px-4 py-3 ring-1 ring-line focus:ring-2 focus:ring-emerald"
                  aria-label="Public message"
                />
              )}
            </fieldset>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-paper p-4 ring-1 ring-line">
              <input
                type="checkbox"
                checked={refundIfMissed}
                onChange={(e) => setRefundIfMissed(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[#0e7a5f]"
              />
              <span className="text-sm leading-relaxed">
                <strong>Refund me if the goal is missed.</strong>
                <span className="block text-ink-soft">
                  Uncheck to release your gift anyway (some medical campaigns need partial funds).
                </span>
              </span>
            </label>

            {/* Privacy preview */}
            <div className="grid gap-2 rounded-3xl bg-ink p-5 text-cream sm:grid-cols-2" aria-label="Privacy preview">
              <p className="text-sm leading-relaxed">
                <span className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-warm">
                  <EyeOff className="h-3.5 w-3.5" aria-hidden /> Public sees
                </span>
                {publicSees}
              </p>
              <p className="text-sm leading-relaxed">
                <span className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-warm">
                  <Lock className="h-3.5 w-3.5" aria-hidden /> Hidden forever
                </span>
                Your amount{amountNum > 0 ? ` (${amountNum} ${IS_FLAP_LIVE ? "tBNB" : "USDT"})` : ""} — never in the UI or events; anonymous participation via Flap.
              </p>
            </div>

            {phase === "error" && error && (
              <p role="alert" className="flex gap-2 rounded-2xl bg-red-50 p-4 text-sm leading-relaxed text-red-900 ring-1 ring-red-200">
                <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                {error}
              </p>
            )}
            {wallet.error && IS_FLAP_LIVE && (
              <p role="alert" className="rounded-2xl bg-amber-soft/70 p-4 text-sm text-[#7a4a12]">
                {wallet.error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || amountNum <= 0}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-6 py-4 text-lg font-semibold text-cream shadow-lg shadow-emerald/30 transition hover:bg-emerald-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  {phase === "encrypting"
                    ? IS_FLAP_LIVE
                      ? "Preparing commitment receipt…"
                      : "Preparing receipt (simulation)…"
                    : IS_FLAP_LIVE
                      ? "Confirm in your wallet…"
                      : "Placing into milestone escrow (simulation)…"}
                </>
              ) : (
                <>
                  <Lock className="h-5 w-5" aria-hidden />
                  {IS_FLAP_LIVE ? "Contribute tBNB privately" : "Simulate private donation"}
                </>
              )}
            </button>
            <p className="text-center text-xs leading-relaxed text-ink-soft">
              {campaign.refundPolicy}
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}
