import Link from "next/link";
import { FLAP_LAUNCHER, IS_FLAP_LIVE } from "@/lib/flap";
export function Footer() {
  return (
    <footer className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-soft">
        <p>CoverMe — Private giving. Public proof.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1 font-medium">
          {[["/campaigns","Campaigns"],["/create","Start a campaign"],["/demo","Demo"],["/dashboard","Dashboard"],["/privacy","Privacy"]].map(([href,label])=>(
            <Link key={href} href={href} className="hover:text-emerald-deep">{label}</Link>))}
        </nav>
        <p>{IS_FLAP_LIVE ? `Live on BSC testnet · Flap Launcher ${FLAP_LAUNCHER.slice(0,6)}…${FLAP_LAUNCHER.slice(-4)}` : "Demo mode"}</p>
        <p>No approval · No donor refunds · Testnet only</p>
      </div>
    </footer>
  );
}
