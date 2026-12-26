"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Campaign } from "@/lib/data";
import { getLocalCampaign, localCampaignToCampaign } from "@/lib/store";
import { CampaignClient } from "./CampaignClient";

export function LocalCampaign({ id }: { id: string }) {
  const [campaign, setCampaign] = useState<Campaign | null | undefined>(undefined);
  useEffect(() => {
    const local = getLocalCampaign(id);
    setCampaign(local ? localCampaignToCampaign(local) : null);
  }, [id]);
  if (campaign === undefined) return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-ink-soft">Loading campaign…</div>;
  if (!campaign) return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="font-display text-4xl font-semibold">Campaign not found on this device</h1>
      <p className="mx-auto mt-3 max-w-xl text-ink-soft">Created campaigns are stored in the browser that published them in this build, so this link only opens there until onchain listing is wired. Demo campaigns open anywhere.</p>
      <Link href="/campaigns" className="mt-6 inline-flex rounded-full bg-emerald px-6 py-3 font-semibold text-cream">Browse campaigns</Link>
    </div>);
  return <CampaignClient campaign={campaign} />;
}
