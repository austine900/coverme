import { notFound } from "next/navigation";
import { DEMO_CAMPAIGNS, getCampaign } from "@/lib/data";
import { CampaignClient } from "./CampaignClient";

export function generateStaticParams() {
  return DEMO_CAMPAIGNS.map((c) => ({ id: c.id }));
}

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) notFound();
  return <CampaignClient campaign={campaign} />;
}
