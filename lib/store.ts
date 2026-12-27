"use client";

/**
 * Local-only state for demo mode: simulated donations + private receipts.
 * Stored in this browser's localStorage. Nothing here is onchain and the UI
 * labels it as a simulation wherever it appears.
 */

export interface Receipt {
  id: string;
  campaignId: string;
  campaignTitle: string;
  /** The donor's own amount — visible only on their private receipt. */
  amountUsdt: number;
  unit?: string;
  display: "anonymous" | "name" | "message";
  displayName?: string;
  message?: string;
  donorAddress?: string;
  mode: "demo" | "live";
  txHash?: string;
  createdAt: string;
}

export interface DemoOverlay {
  /** Extra percentage points from simulated donations in this browser. */
  extraPercent: number;
  extraDonors: number;
}

const RECEIPTS_KEY = "coverme.receipts.v1";
const OVERLAY_KEY = "coverme.overlay.v1";
const CAMPAIGNS_KEY = "coverme.campaigns.v1";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable — demo still works for the session */
  }
}

export function saveReceipt(receipt: Receipt) {
  const all = read<Record<string, Receipt>>(RECEIPTS_KEY, {});
  all[receipt.id] = receipt;
  write(RECEIPTS_KEY, all);
}

export function getReceipt(id: string): Receipt | null {
  return read<Record<string, Receipt>>(RECEIPTS_KEY, {})[id] ?? null;
}

export function getOverlay(campaignId: string): DemoOverlay {
  return read<Record<string, DemoOverlay>>(OVERLAY_KEY, {})[campaignId] ?? {
    extraPercent: 0,
    extraDonors: 0,
  };
}

/** Apply a simulated donation: moves the public % and donor count only. */
export function applyDemoDonation(
  campaignId: string,
  amountUsdt: number,
  goalUsdt: number,
): DemoOverlay {
  const all = read<Record<string, DemoOverlay>>(OVERLAY_KEY, {});
  const current = all[campaignId] ?? { extraPercent: 0, extraDonors: 0 };
  const next: DemoOverlay = {
    extraPercent: current.extraPercent + (amountUsdt / goalUsdt) * 100,
    extraDonors: current.extraDonors + 1,
  };
  all[campaignId] = next;
  write(OVERLAY_KEY, all);
  return next;
}

export function newReceiptId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `cm-${Date.now().toString(36)}-${rand}`;
}

export interface LocalCampaign {
  id: string; title: string; category: string; beneficiary: string;
  goalLabel: string; days: number; organizerAddress: string;
  milestones: { title: string; sharePct: number }[]; createdAt: string;
  story?: string; location?: string; goalNgn?: number;
  payoutTo?: string; updatedAt?: string;
}
export function saveLocalCampaign(c: LocalCampaign) {
  const all = read<LocalCampaign[]>(CAMPAIGNS_KEY, []);
  write(CAMPAIGNS_KEY, [c, ...all.filter((x) => x.id !== c.id)]);
}
export function getLocalCampaignsByOrganizer(address: string): LocalCampaign[] {
  const a = address.toLowerCase();
  return read<LocalCampaign[]>(CAMPAIGNS_KEY, []).filter((c) => c.organizerAddress.toLowerCase() === a);
}
export function getReceiptsByAddress(address: string): Receipt[] {
  const a = address.toLowerCase();
  return Object.values(read<Record<string, Receipt>>(RECEIPTS_KEY, {}))
    .filter((r) => r.donorAddress?.toLowerCase() === a)
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt));
}

export function getAllLocalCampaigns(): LocalCampaign[] {
  return read<LocalCampaign[]>(CAMPAIGNS_KEY, [])
    .slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
export function getLocalCampaign(id: string): LocalCampaign | null {
  return getAllLocalCampaigns().find((c)=>c.id===id) ?? null;
}
export function updateLocalCampaign(id: string, patch: Partial<LocalCampaign>): LocalCampaign | null {
  const all = read<LocalCampaign[]>(CAMPAIGNS_KEY, []);
  let updated: LocalCampaign | null = null;
  const next = all.map((c)=>{ if(c.id!==id) return c; updated={...c,...patch,id:c.id,updatedAt:new Date().toISOString()}; return updated; });
  if (updated) write(CAMPAIGNS_KEY, next);
  return updated;
}
export function deleteLocalCampaign(id: string) {
  write(CAMPAIGNS_KEY, read<LocalCampaign[]>(CAMPAIGNS_KEY, []).filter((c)=>c.id!==id));
}
import type { Campaign, Category } from "@/lib/data";
export function localCampaignToCampaign(c: LocalCampaign): Campaign {
  const daysLeft = Math.max(0, c.days - Math.floor((Date.now()-new Date(c.createdAt).getTime())/86400000));
  let cum=0;
  return {
    id:c.id, onchainId:0, title:c.title,
    category:(["Medical","School","Community","Emergency","Funeral"].includes(c.category)?c.category:"Community") as Category,
    beneficiary:c.beneficiary, location:c.location||"Location not set",
    organizer:`${c.organizerAddress.slice(0,6)}…${c.organizerAddress.slice(-4)}`,
    organizerAddress:c.organizerAddress,
    story:[c.story||"This campaign was created on CoverMe and is live immediately — no approval."],
    goalLabel:c.goalLabel, goalUsdt:Math.max(1,Math.round((c.goalNgn||150000)/1500)),
    percent:0, donorCount:0, daysLeft,
    payoutTo:c.payoutTo||"Beneficiary at deadline payout",
    payoutPolicy:"Beneficiary is paid whatever is raised at the deadline, goal met or not. No donor refunds.",
    milestones:c.milestones.map((m)=>{cum+=m.sharePct;return{title:m.title,sharePct:m.sharePct,thresholdPct:cum,status:"planned" as const,detail:"Spending plan (display only): payout is not gated on milestones."};}),
    art:{from:"#0b5d48",via:"#12805f",to:"#e8a33d",monogram:(c.beneficiary.trim()[0]||"C").toUpperCase()},
    updates:[{when:"Live",text:"Campaign live immediately — no approval gate. Listed publicly on CoverMe in this browser."}],
    source:"local",
  };
}

/** Share links carry the campaign itself (base64url JSON in ?c=), so a link
 *  opens on any device even though there is no backend listing yet. The
 *  recipient's browser saves it, so it then appears in their campaign list. */
export function encodeCampaignForShare(c: LocalCampaign): string {
  const bytes = new TextEncoder().encode(JSON.stringify(c));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function campaignSharePath(c: LocalCampaign): string {
  return `/campaign/${c.id}?c=${encodeCampaignForShare(c)}`;
}
export function decodeSharedCampaign(encoded: string, expectedId: string): LocalCampaign | null {
  try {
    const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const c = JSON.parse(new TextDecoder().decode(bytes)) as LocalCampaign;
    if (!c || c.id !== expectedId || typeof c.title !== "string" || !Array.isArray(c.milestones)) return null;
    return c;
  } catch { return null; }
}
