import Link from "next/link";
import { HeartHandshake, ShieldCheck } from "lucide-react";
import { FLAP_LAUNCHER, IS_FLAP_LIVE } from "@/lib/flap";

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink text-cream">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald text-cream">
              <HeartHandshake className="h-5 w-5" aria-hidden />
            </span>
            <span className="font-display text-2xl font-semibold">
              Cover<span className="text-amber-warm">Me</span>
            </span>
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/70">
            Private giving. Public proof. Private crowdfunding on BNB Chain via
            Flap Pool Launch — anonymous participation, deadline payout whatever raised (no refunds/no approval),
            verifiable by everyone. Zama FHE is a supporting privacy layer.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-sm">
          {[
            ["/campaigns", "Explore campaigns"],
            ["/create", "Start a campaign"],
            ["/demo", "Judge demo"],
            ["/dashboard", "Dashboard"],
            ["/privacy", "How privacy works"],
            ["/privacy#limits", "Honest limits"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-2 py-1.5 text-cream/80 transition hover:bg-white/10 hover:text-cream">
              {label}
            </Link>
          ))}
        </nav>
        <div className="rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-5 w-5 text-amber-warm" aria-hidden />
            Honest status
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream/70">
            {IS_FLAP_LIVE
              ? `Live on BSC testnet: Flap demo Launcher ${FLAP_LAUNCHER.slice(0,6)}…${FLAP_LAUNCHER.slice(-4)}. Demo campaign stories, test tBNB only — no real money.`
              : "Demo mode: campaigns are labelled examples and donations are local simulations."}
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-cream/50">
        Built for the BNB Chain Privacy Hackathon (Flap track) · Testnet only · No donor amounts are ever public
      </div>
    </footer>
  );
}
