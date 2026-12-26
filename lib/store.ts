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
