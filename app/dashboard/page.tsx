"use client";

import Link from "next/link";
import { Clock, FlaskConical, HandCoins, Pencil, Plus, ReceiptText, Share2, Trash2, Users, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { DEMO_CAMPAIGNS } from "@/lib/data";
import { deleteLocalCampaign, getLocalCampaignsByOrganizer, getReceiptsByAddress, updateLocalCampaign, type LocalCampaign, type Receipt } from "@/lib/store";
import { useWallet } from "@/lib/wallet";
import { FLAP_LAUNCHER, coverMeLauncherAbi } from "@/lib/flap";
import { BSC_TESTNET } from "@/lib/abi";
import { CampaignCard } from "@/components/CampaignCard";
import { DemoBadge, ProgressRing, Reveal } from "@/components/ui";

interface ChainState {
  progressBps: number; donorCount: number; launched: boolean;
  paidOut: boolean | null; creator: string | null; myContributionTbnb: string | null;
}

export default function DashboardPage() {
  const wallet = useWallet();
  const address = wallet.address;
  const [mine, setMine] = useState<LocalCampaign[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [chain, setChain] = useState<ChainState | null>(null);
  const [chainError, setChainError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LocalCampaign | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  function refreshMine() { if (address) setMine(getLocalCampaignsByOrganizer(address)); }
  async function shareCampaign(c: LocalCampaign) {
    const url = `${window.location.origin}/campaign/${c.id}`;
    try { if (navigator.share) { await navigator.share({ title: c.title, url }); return; } throw new Error("no share"); }
    catch { try { await navigator.clipboard.writeText(url); setNotice("Campaign link copied — share it anywhere."); } catch { setNotice(url); } }
  }

  useEffect(() => {
    if (!address) { setMine([]); setReceipts([]); return; }
    setMine(getLocalCampaignsByOrganizer(address));
    setReceipts(getReceiptsByAddress(address));
  }, [address]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { createPublicClient, http, formatEther } = await import("viem");
        const client = createPublicClient({ transport: http(BSC_TESTNET.rpcUrl) });
        const base = { address: FLAP_LAUNCHER as `0x${string}`, abi: coverMeLauncherAbi } as const;
        const [progress, donors, launched] = await Promise.all([
          client.readContract({ ...base, functionName: "progressBps" }),
          client.readContract({ ...base, functionName: "donorCount" }),
          client.readContract({ ...base, functionName: "launched" }),
        ]);
        const opt = async <T,>(fn: () => Promise<T>): Promise<T | null> => { try { return await fn(); } catch { return null; } };
        const paidOut = await opt(() => client.readContract({ ...base, functionName: "paidOut" }));
        const creator = await opt(() => client.readContract({ ...base, functionName: "creator" }));
        const mineWei = address
          ? await opt(() => client.readContract({ ...base, functionName: "myContribution", account: address as `0x${string}` }))
          : null;
        if (!cancelled) setChain({
          progressBps: Number(progress), donorCount: Number(donors), launched: Boolean(launched),
          paidOut: paidOut === null ? null : Boolean(paidOut),
          creator: creator ? String(creator) : null,
          myContributionTbnb: mineWei === null ? null : formatEther(mineWei as bigint),
        });
      } catch (e) {
        if (!cancelled) setChainError(e instanceof Error ? e.message : "Chain read failed");
      }
    })();
    return () => { cancelled = true; };
  }, [address]);

  const isLiveCreator = !!(address && chain?.creator && chain.creator.toLowerCase() === address.toLowerCase());
  const short = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-widest text-emerald">Dashboard</p>
        <h1 className="mt-3 font-display text-5xl font-semibold leading-tight sm:text-6xl">
          {address ? "Your dashboard." : "Connect to see your dashboard."}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          {address
            ? <>Connected as <strong className="text-ink">{short}</strong>{wallet.onBscTestnet ? " on BSC testnet" : " — switch to BSC testnet (97)"}. Campaigns and contributions below are yours, read by wallet address. Demo campaigns are separate, at the bottom.</>
            : "Your campaigns and contributions are tied to your wallet address. Connect a wallet — demo data is labelled separately below and is never shown as yours."}
        </p>
        {!address && (
          <button onClick={wallet.openWalletModal} className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald px-7 py-3.5 text-lg font-semibold text-cream shadow-lg shadow-emerald/25 transition hover:bg-emerald-deep">
            <Wallet className="h-5 w-5" aria-hidden /> Connect wallet
          </button>
        )}
      </Reveal>

      {address && (
        <>
          {notice && <p role="status" className="mt-6 rounded-2xl bg-mint px-4 py-3 font-medium text-emerald-deep">{notice}</p>}
          <section aria-label="Your campaigns" className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-3xl font-semibold">Your campaigns</h2>
              <Link href="/create" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 font-semibold text-cream transition hover:bg-emerald-deep">
                <Plus className="h-4 w-4" aria-hidden /> Start a campaign
              </Link>
            </div>
            {mine.length === 0 && !isLiveCreator ? (
              <div className="mt-5 rounded-[2rem] bg-cream p-8 text-center ring-1 ring-line">
                <p className="font-display text-2xl font-semibold">No campaigns yet for {short}</p>
                <p className="mx-auto mt-2 max-w-md text-ink-soft">Publish one — it goes live immediately, no approval. Beneficiary is paid whatever is raised at the deadline.</p>
                <Link href="/create" className="mt-5 inline-flex rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep">Start a campaign</Link>
              </div>
            ) : (
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {mine.map((c) => (
                  <article key={c.id} className="rounded-[1.75rem] bg-cream p-6 ring-1 ring-line">
                    <p className="text-xs font-bold uppercase tracking-widest text-emerald">Yours · live — no approval</p>
                    <h3 className="mt-2 font-display text-2xl font-semibold">{c.title}</h3>
                    <p className="mt-1 text-sm text-ink-soft">For {c.beneficiary} · goal {c.goalLabel} · {c.days} days</p>
                    <ul className="mt-4 space-y-1.5 text-sm text-ink-soft">
                      {c.milestones.map((m) => <li key={m.title}>{m.sharePct}% — {m.title} <span className="text-xs">(spending plan, display only)</span></li>)}
                    </ul>
                    <p className="mt-4 text-sm font-medium">Deadline payout: beneficiary receives whatever is raised. No refunds.</p>
                    <p className="mt-1 text-xs text-ink-soft">Listed publicly on the campaigns page (this browser, in this build).</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={`/campaign/${c.id}`} className="rounded-full bg-emerald px-4 py-2 text-sm font-semibold text-cream transition hover:bg-emerald-deep">View public page</Link>
                      <button onClick={() => setEditing({ ...c })} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-sm font-semibold ring-1 ring-line transition hover:bg-sand"><Pencil className="h-4 w-4" aria-hidden /> Edit</button>
                      <button onClick={() => shareCampaign(c)} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-sm font-semibold ring-1 ring-line transition hover:bg-sand"><Share2 className="h-4 w-4" aria-hidden /> Share</button>
                      <button onClick={() => { if (window.confirm(`Delete "${c.title}"? This removes it from the public list and your dashboard on this device.`)) { deleteLocalCampaign(c.id); refreshMine(); setNotice("Campaign deleted."); } }} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-line transition hover:bg-red-50"><Trash2 className="h-4 w-4" aria-hidden /> Delete</button>
                    </div>
                    {editing?.id === c.id && (
                      <form className="mt-5 space-y-3 rounded-3xl bg-paper p-4 ring-1 ring-line" onSubmit={(e) => { e.preventDefault(); updateLocalCampaign(c.id, { title: editing.title.trim(), beneficiary: editing.beneficiary.trim(), goalLabel: editing.goalLabel.trim(), days: Number(editing.days) || c.days, story: editing.story, location: editing.location }); setEditing(null); refreshMine(); setNotice("Campaign updated — public page and list now show the changes."); }}>
                        <label className="block text-sm font-semibold">Title<input value={editing.title} onChange={(e)=>setEditing({...editing,title:e.target.value})} className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 ring-1 ring-line" /></label>
                        <label className="block text-sm font-semibold">Beneficiary<input value={editing.beneficiary} onChange={(e)=>setEditing({...editing,beneficiary:e.target.value})} className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 ring-1 ring-line" /></label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-sm font-semibold">Goal label<input value={editing.goalLabel} onChange={(e)=>setEditing({...editing,goalLabel:e.target.value})} className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 ring-1 ring-line" /></label>
                          <label className="block text-sm font-semibold">Days<input inputMode="numeric" value={editing.days} onChange={(e)=>setEditing({...editing,days:Number(e.target.value.replace(/[^0-9]/g,""))||0})} className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 ring-1 ring-line" /></label>
                        </div>
                        <label className="block text-sm font-semibold">Location<input value={editing.location ?? ""} onChange={(e)=>setEditing({...editing,location:e.target.value})} className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 ring-1 ring-line" /></label>
                        <label className="block text-sm font-semibold">Story<textarea rows={4} value={editing.story ?? ""} onChange={(e)=>setEditing({...editing,story:e.target.value})} className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 ring-1 ring-line" /></label>
                        <div className="flex gap-2">
                          <button type="submit" className="rounded-full bg-emerald px-5 py-2.5 font-semibold text-cream">Save changes</button>
                          <button type="button" onClick={()=>setEditing(null)} className="rounded-full bg-cream px-5 py-2.5 font-semibold ring-1 ring-line">Cancel</button>
                        </div>
                      </form>
                    )}
                  </article>
                ))}
                {isLiveCreator && chain && (
                  <article className="rounded-[1.75rem] bg-ink p-6 text-cream">
                    <p className="text-xs font-bold uppercase tracking-widest text-amber-warm">Yours · live Flap Launcher</p>
                    <p className="mt-2 break-all font-mono text-sm">{FLAP_LAUNCHER}</p>
                    <p className="mt-3">{(chain.progressBps / 100).toFixed(2)}% of target · {chain.donorCount} donors · {chain.launched ? "launched" : "not launched yet"}</p>
                  </article>
                )}
              </div>
            )}
          </section>

          <section aria-label="Your contributions" className="mt-12">
            <h2 className="font-display text-3xl font-semibold">Your contributions</h2>
            {receipts.length === 0 ? (
              <div className="mt-5 rounded-[2rem] bg-cream p-8 text-center ring-1 ring-line">
                <ReceiptText className="mx-auto h-10 w-10 text-emerald" aria-hidden />
                <p className="mt-3 font-display text-2xl font-semibold">No contributions from {short} yet</p>
                <p className="mx-auto mt-2 max-w-md text-ink-soft">When you donate with this wallet, your private receipts appear here — amounts visible only to you.</p>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {receipts.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cream p-5 ring-1 ring-line">
                    <div>
                      <p className="font-semibold">{r.campaignTitle}</p>
                      <p className="text-sm text-ink-soft">{r.amountUsdt} {r.unit ?? "USDT"} · {r.mode} · {new Date(r.createdAt).toLocaleDateString()}</p>
                    </div>
                    <Link href={`/receipt/${r.id}`} className="rounded-full bg-paper px-4 py-2 text-sm font-semibold ring-1 ring-line transition hover:bg-sand">Private receipt</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section aria-label="Live Flap Launcher on BSC testnet" className="mt-12 rounded-[2rem] bg-cream p-6 ring-1 ring-line sm:p-8">
        <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-emerald">
          <HandCoins className="h-4 w-4" aria-hidden /> Live Flap Launcher · BSC testnet
        </p>
        {chain ? (
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <ProgressRing percent={chain.progressBps / 100} size={112} />
            <dl className="space-y-2 text-[15px]">
              <div className="flex items-center gap-2 font-medium"><Users className="h-4 w-4 text-emerald" aria-hidden /> {chain.donorCount} donors onchain</div>
              <div className="flex items-center gap-2 font-medium"><Clock className="h-4 w-4 text-emerald" aria-hidden /> {chain.launched ? "Support token launched" : "Accumulating toward launch / deadline settle"}</div>
              <div className="break-all font-mono text-xs text-ink-soft">{FLAP_LAUNCHER}</div>
              {address && chain.myContributionTbnb !== null && (
                <div className="font-medium">Your onchain contribution: {chain.myContributionTbnb} tBNB</div>
              )}
              {address && chain.myContributionTbnb === null && (
                <div className="text-sm text-ink-soft">Live Launcher is the previous deployment (redeploy pending for redesigned contract) — per-wallet contribution read unavailable there; receipts above are yours.</div>
              )}
            </dl>
          </div>
        ) : (
          <p className="mt-4 text-ink-soft" role="status">{chainError ? `Chain read failed: ${chainError}` : "Reading BSC testnet…"}</p>
        )}
        <p className="mt-4 text-sm text-ink-soft">Deadline settle: launch if Flap floor met, else direct payout — beneficiary paid whatever was raised, no refunds, no approval.</p>
      </section>

      <section aria-label="Demo campaigns" className="mt-16">
        <div className="flex items-center gap-3">
          <FlaskConical className="h-6 w-6 text-[#7a4a12]" aria-hidden />
          <h2 className="font-display text-3xl font-semibold">Demo campaigns</h2>
          <DemoBadge />
        </div>
        <p className="mt-2 max-w-2xl text-ink-soft">Labelled examples — not yours, not real people, never real money. Shown separately from your dashboard above.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {DEMO_CAMPAIGNS.map((c) => <CampaignCard key={c.id} campaign={c} />)}
        </div>
      </section>
    </div>
  );
}
