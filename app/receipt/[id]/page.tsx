"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BadgeCheck,
  ExternalLink,
  FlaskConical,
  Lock,
  ReceiptText,
  Share2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { BSC_TESTNET } from "@/lib/abi";
import { ngnEstimate } from "@/lib/format";
import { getReceipt, type Receipt } from "@/lib/store";
import { Reveal } from "@/components/ui";

/**
 * Private receipt: proof of a gift that only the donor holds.
 * Demo receipts live in this browser's localStorage — which is exactly the
 * point to explain: selective sharing, not a public record.
 */
export default function ReceiptPage() {
  const params = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setReceipt(getReceipt(params.id));
  }, [params.id]);

  async function share() {
    const text =
      "I gave privately through CoverMe — amount hidden, milestones verifiable. Private giving, public proof.";
    try {
      if (navigator.share) {
        await navigator.share({ title: "CoverMe private receipt", text });
        return;
      }
      throw new Error("no native share");
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      } catch {
        /* clipboard unavailable */
      }
    }
  }

  if (receipt === undefined) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center" role="status">
        <ReceiptText className="mx-auto h-12 w-12 animate-pulse text-emerald" aria-hidden />
        <p className="mt-4 font-display text-2xl font-semibold">Opening your private receipt…</p>
      </div>
    );
  }

  if (receipt === null) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <Lock className="mx-auto h-14 w-14 text-emerald" aria-hidden />
        <h1 className="mt-5 font-display text-4xl font-semibold sm:text-5xl">
          This receipt isn&apos;t on this device
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-lg leading-relaxed text-ink-soft">
          That&apos;s by design. A CoverMe receipt is private proof held by the
          donor — in this demo build it lives only in the browser that made
          the simulated donation, so there is no public page to look up.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/demo" className="rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep">
            Make a demo donation
          </Link>
          <Link href="/campaigns" className="rounded-full bg-cream px-6 py-3 font-semibold ring-1 ring-line transition hover:bg-sand">
            Explore campaigns
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:py-20">
      <Reveal>
        <div className="overflow-hidden rounded-[2rem] bg-cream shadow-[0_30px_70px_-30px_rgb(11_93_72/0.5)] ring-1 ring-line">
          <div className="bg-emerald-deep px-7 py-8 text-cream sm:px-10">
            <p className="flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-widest text-amber-warm">
              <ReceiptText className="h-4 w-4" aria-hidden /> Private receipt
              {receipt.mode === "demo" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] text-[#7a4a12]">
                  <FlaskConical className="h-3 w-3" aria-hidden /> Demo simulation
                </span>
              )}
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight">
              You covered someone.
            </h1>
            <p className="mt-2 text-cream/80">
              This page is yours. Share it selectively — or not at all.
            </p>
          </div>

          <dl className="space-y-5 px-7 py-8 sm:px-10">
            <div className="flex items-start justify-between gap-4 border-b border-dashed border-line pb-5">
              <dt className="text-sm font-bold uppercase tracking-widest text-ink-soft">
                Your amount (only you)
              </dt>
              <dd className="text-right">
                <span className="font-display text-4xl font-semibold text-emerald-deep">
                  {receipt.amountUsdt} {receipt.unit ?? "USDT"}
                </span>
                {receipt.unit !== "tBNB" && <span className="block text-sm text-ink-soft">{ngnEstimate(receipt.amountUsdt)} est.</span>}
              </dd>
            </div>
            {[
              ["Campaign", receipt.campaignTitle],
              [
                "Public display",
                receipt.display === "anonymous"
                  ? "Anonymous — “a private donor gave”"
                  : receipt.display === "name"
                    ? `Name only (${receipt.displayName ?? "—"}), amount hidden`
                    : `Name + message, amount hidden`,
              ],
              ...(receipt.message ? [["Your message", `“${receipt.message}”`] as [string, string]] : []),
              [
                "If goal is missed",
                "Beneficiary paid whatever was raised at deadline — no refunds",
              ],
              ["Receipt ID", receipt.id],
              ["Date", new Date(receipt.createdAt).toLocaleString()],
              [
                "Mode",
                receipt.mode === "demo"
                  ? "Demo simulation — no transaction was sent"
                  : "BSC testnet transaction",
              ],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-6">
                <dt className="shrink-0 text-sm font-bold uppercase tracking-widest text-ink-soft">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
            {receipt.txHash && (
              <div className="flex items-start justify-between gap-6">
                <dt className="shrink-0 text-sm font-bold uppercase tracking-widest text-ink-soft">Transaction</dt>
                <dd>
                  <a
                    href={`${BSC_TESTNET.explorer}/tx/${receipt.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-emerald-deep hover:underline"
                  >
                    View on BSCScan <ExternalLink className="h-4 w-4" aria-hidden />
                  </a>
                </dd>
              </div>
            )}
          </dl>

          <div className="bg-mint/60 px-7 py-6 sm:px-10">
            <p className="flex gap-2.5 text-sm leading-relaxed text-ink">
              <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-deep" aria-hidden />
              What the public record shows: one more private donor, and the
              percentage moved. Your amount is not on it
              {receipt.mode === "demo"
                ? " — and in this demo, nothing was sent onchain at all."
                : " — anonymous participation via the Flap Launcher (tx value is visible on the explorer, honest limit)." }
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={() => void share()}
                className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 font-semibold text-cream transition hover:bg-emerald-deep"
              >
                <Share2 className="h-4 w-4" aria-hidden />
                {copied ? "Copied — amount not included" : "Share the cause (not the amount)"}
              </button>
              <Link
                href={`/campaign/${receipt.campaignId}`}
                className="inline-flex items-center gap-2 rounded-full bg-cream px-5 py-2.5 font-semibold ring-1 ring-line transition hover:bg-sand"
              >
                Back to campaign
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
