"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, Menu, Wallet, X } from "lucide-react";
import { useState } from "react";
import { useWallet } from "@/lib/wallet";
import { WalletModal } from "@/components/WalletModal";
import { shortAddress } from "@/lib/format";
import { IS_FLAP_LIVE } from "@/lib/flap";

const LINKS = [
  { href: "/campaigns", label: "Campaigns" },
  { href: "/privacy", label: "How it works" },
  { href: "/privacy", label: "Privacy" },
  { href: "/demo", label: "Demo" },
  { href: "/dashboard", label: "Dashboard" },
];

export function WalletButton() {
  const { address, connecting, disconnect, onBscTestnet, openWalletModal } = useWallet();
  if (address) {
    return (
      <button
        onClick={disconnect}
        title={onBscTestnet ? "Connected to BSC testnet — click to forget" : "Wrong network — click to forget"}
        className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-2 text-sm font-semibold text-emerald-deep ring-1 ring-emerald/30 transition hover:bg-emerald hover:text-cream"
      >
        <span className={`h-2 w-2 rounded-full ${onBscTestnet ? "bg-emerald" : "bg-amber-warm"}`} />
        {shortAddress(address)}
        <span className="hidden text-xs font-medium opacity-75 sm:inline">
          {onBscTestnet ? "BSC testnet" : "wrong network"}
        </span>
      </button>
    );
  }
  return (
    <>
      <button
        onClick={openWalletModal}
        disabled={connecting}
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-ink px-3.5 py-2 text-sm font-semibold text-cream transition hover:bg-emerald-deep disabled:opacity-60 sm:px-4"
      >
        <Wallet className="h-4 w-4" aria-hidden />
        {connecting ? "Connecting…" : "Connect wallet"}
      </button>
      <WalletModal />
    </>
  );
}

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-3 z-40 px-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full bg-cream/95 px-4 shadow-[0_18px_45px_-20px_rgb(22_33_28/0.35)] ring-1 ring-line backdrop-blur-md sm:px-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="CoverMe home">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-cream">
            <HeartHandshake className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">
            Cover<span className="text-emerald">Me</span>
          </span>
          {!IS_FLAP_LIVE && (
            <span className="hidden rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#7a4a12] md:inline">
              Demo mode
            </span>
          )}
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className={`rounded-full px-4 py-2 text-sm font-medium transition hover:bg-sand ${
                pathname === l.href ? "bg-sand text-ink" : "text-ink-soft"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/create"
            className="hidden rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream transition hover:bg-emerald-deep sm:inline-block"
          >
            Start a campaign
          </Link>
          <WalletButton />
          <button
            className="rounded-full p-2 hover:bg-sand lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="mx-auto mt-2 max-w-5xl rounded-[1.75rem] bg-cream px-4 pb-4 pt-2 shadow-xl ring-1 ring-line lg:hidden" aria-label="Mobile">
          {[...LINKS, { href: "/create", label: "Start a campaign" }].map((l) => (
            <Link
              key={l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-4 py-3 font-medium text-ink hover:bg-sand"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
