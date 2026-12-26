import Link from "next/link";
import { HeartHandshake, ShieldCheck } from "lucide-react";
import { IS_LIVE_CONTRACT } from "@/lib/abi";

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
            Private giving. Public proof. Crowdfunding on BNB Chain where amounts
            and identities stay encrypted with Zama FHE, and milestones stay
            verifiable by everyone.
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
            {IS_LIVE_CONTRACT
              ? "Connected to a CoverMe contract on BSC testnet. Testnet only — no real money."
              : "Demo mode: campaigns are labelled examples, donations are local simulations, and no transaction is sent. BSC testnet + Zama FHE integration is wired in code and activates when a contract address is configured."}
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-cream/50">
        Built for the BNB Chain Privacy Hackathon (Flap track) · Testnet only · No donor amounts are ever public
      </div>
    </footer>
  );
}
