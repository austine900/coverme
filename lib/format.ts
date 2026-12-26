/** Rough NGN estimate for display only — labelled as an estimate in the UI. */
export const NGN_PER_USDT_ESTIMATE = 1500;

export function ngnEstimate(usdt: number): string {
  const ngn = Math.round(usdt * NGN_PER_USDT_ESTIMATE);
  return `≈ ₦${ngn.toLocaleString("en-NG")}`;
}

export function shortAddress(addr: string): string {
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}
