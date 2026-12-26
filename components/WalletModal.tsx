"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Loader2, Wallet, X } from "lucide-react";
import { useWallet, walletDeepLink, WALLET_CONNECT_PROJECT_ID, type WalletKind } from "@/lib/wallet";

const OPTIONS: { kind: Exclude<WalletKind, "injected">; name: string; hint: string }[] = [
  { kind: "metamask", name: "MetaMask", hint: "Opens the MetaMask app, then CoverMe inside it" },
  { kind: "trust", name: "Trust Wallet", hint: "Opens Trust Wallet, then CoverMe inside it" },
  { kind: "okx", name: "OKX Wallet", hint: "Opens OKX Wallet, then CoverMe inside it" },
  { kind: "bitget", name: "Bitget Wallet", hint: "Opens Bitget Wallet, then CoverMe inside it" },
];

export function WalletModal() {
  const { address, connecting, connect, detected, error } = useWallet();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("coverme:open-wallet-modal", show);
    return () => window.removeEventListener("coverme:open-wallet-modal", show);
  }, []);
  useEffect(() => { if (address) setOpen(false); }, [address]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const pick = async (kind: WalletKind) => {
    if (kind === "injected" || detected.includes(kind)) {
      const acc = await connect(kind);
      if (acc) setOpen(false);
      return;
    }
    // No injected provider for this wallet in this browser: deep-link
    // into the wallet app's in-app browser. ?autoconnect=1 makes the
    // connect prompt + BSC testnet switch fire on arrival.
    sessionStorage.setItem("coverme-autoconnect", "1");
    window.location.href = walletDeepLink(kind as Exclude<WalletKind, "injected">, window.location.href);
  };

  // Portal to body: the sticky nav's backdrop-blur would otherwise trap
  // position:fixed inside the header.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Connect wallet">
      <button aria-label="Close" className="absolute inset-0 cursor-default" onClick={() => setOpen(false)} />
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-cream p-6 shadow-2xl ring-1 ring-line sm:rounded-[2rem]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Connect wallet</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              Pick your wallet. On mobile it opens the app, loads CoverMe inside
              it, asks you to approve, and switches to BSC testnet (chain 97).
            </p>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close wallet options" className="rounded-full p-2 hover:bg-sand">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {detected.includes("injected") && (
            <button onClick={() => void pick("injected")} disabled={connecting}
              className="flex w-full items-center gap-3 rounded-2xl bg-mint px-4 py-3.5 text-left ring-1 ring-emerald/30 transition hover:bg-emerald hover:text-cream disabled:opacity-60">
              <Wallet className="h-5 w-5 shrink-0" aria-hidden />
              <span className="flex-1">
                <span className="block font-semibold">Browser wallet</span>
                <span className="block text-xs opacity-80">Detected in this browser — connect here</span>
              </span>
              {connecting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ChevronRight className="h-5 w-5" aria-hidden />}
            </button>
          )}
          {OPTIONS.map((o) => (
            <button key={o.kind} onClick={() => void pick(o.kind)} disabled={connecting}
              className="flex w-full items-center gap-3 rounded-2xl bg-paper px-4 py-3.5 text-left ring-1 ring-line transition hover:bg-sand disabled:opacity-60">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink font-display text-sm font-bold text-cream">
                {o.name.charAt(0)}
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{o.name}</span>
                <span className="block text-xs text-ink-soft">
                  {detected.includes(o.kind) ? "Detected in this browser — connect here" : o.hint}
                </span>
              </span>
              {connecting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ChevronRight className="h-5 w-5 text-ink-soft" aria-hidden />}
            </button>
          ))}
          <div className="flex w-full items-center gap-3 rounded-2xl bg-paper px-4 py-3.5 text-left opacity-60 ring-1 ring-line" aria-disabled="true">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sand font-display text-sm font-bold">W</span>
            <span className="flex-1">
              <span className="block font-semibold">WalletConnect</span>
              <span className="block text-xs text-ink-soft">
                {WALLET_CONNECT_PROJECT_ID
                  ? "Project ID set, connector not bundled in this build"
                  : "Needs a free Reown project ID — not configured yet"}
              </span>
            </span>
          </div>
        </div>

        {error && <p role="alert" className="mt-4 rounded-2xl bg-amber-soft px-4 py-3 text-sm font-medium text-[#7a4a12]">{error}</p>}
        <p className="mt-4 text-xs leading-relaxed text-ink-soft">
          Testnet only: contributions are test tBNB, never real money. CoverMe
          never asks for your seed phrase or private key.
        </p>
      </div>
    </div>,
    document.body,
  );
}
