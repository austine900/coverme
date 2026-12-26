import { DEMO_CAMPAIGNS, getCampaign } from "@/lib/data";
import { CampaignClient } from "./CampaignClient";
import { LocalCampaign } from "./LocalCampaign";

export function generateStaticParams() {
  return DEMO_CAMPAIGNS.map((c) => ({ id: c.id }));
}
export const dynamicParams = true;

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (campaign) return <CampaignClient campaign={campaign} />;
  return <LocalCampaign id={id} />;
}
