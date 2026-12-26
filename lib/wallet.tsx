"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BSC_TESTNET } from "./abi";

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
  providers?: Eip1193Provider[];
  isMetaMask?: boolean;
  isTrust?: boolean;
  isTrustWallet?: boolean;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
  isBitKeep?: boolean;
  isBitgetWallet?: boolean;
}
declare global {
  interface Window {
    ethereum?: Eip1193Provider;
    okxwallet?: Eip1193Provider;
    bitkeep?: { ethereum?: Eip1193Provider };
    trustwallet?: Eip1193Provider;
  }
}

export type WalletKind = "injected" | "metamask" | "trust" | "okx" | "bitget";

const announced: { name: string; rdns: string; provider: Eip1193Provider }[] = [];

function allProviders(): Eip1193Provider[] {
  if (typeof window === "undefined") return [];
  const list: Eip1193Provider[] = [];
  const push = (p?: Eip1193Provider) => { if (p && !list.includes(p)) list.push(p); };
  announced.forEach((a) => push(a.provider));
  if (window.ethereum?.providers?.length) window.ethereum.providers.forEach(push);
  push(window.ethereum);
  push(window.okxwallet);
  push(window.bitkeep?.ethereum);
  push(window.trustwallet);
  return list;
}

function matches(p: Eip1193Provider, kind: WalletKind): boolean {
  if (kind === "injected") return true;
  const meta = announced.find((a) => a.provider === p);
  const tag = `${meta?.name ?? ""} ${meta?.rdns ?? ""}`.toLowerCase();
  switch (kind) {
    case "metamask": return !!p.isMetaMask || tag.includes("metamask");
    case "trust": return !!(p.isTrust || p.isTrustWallet) || tag.includes("trust");
    case "okx": return !!(p.isOkxWallet || p.isOKExWallet) || tag.includes("okx") || (typeof window !== "undefined" && window.okxwallet === p);
    case "bitget": return !!(p.isBitKeep || p.isBitgetWallet) || tag.includes("bitget") || tag.includes("bitkeep") || (typeof window !== "undefined" && window.bitkeep?.ethereum === p);
  }
}

export function getProvider(kind: WalletKind = "injected"): Eip1193Provider | undefined {
  const list = allProviders();
  if (kind !== "injected") return list.find((p) => matches(p, kind));
  return list.find((p) => p.isMetaMask) ?? list[0];
}

export function detectedWallets(): WalletKind[] {
  const kinds: WalletKind[] = [];
  if (allProviders().length) kinds.push("injected");
  (["metamask", "trust", "okx", "bitget"] as WalletKind[]).forEach((k) => {
    if (getProvider(k)) kinds.push(k);
  });
  return kinds;
}

/**
 * Mobile deep links: open CoverMe inside the wallet app's in-app browser
 * with ?autoconnect=1, so on arrival the injected provider is used and
 * the connect prompt + BSC testnet (97) switch fire automatically.
 * There is no true "sign in app then redirect back to Safari/Chrome"
 * without WalletConnect (needs a Reown project ID — not configured);
 * the in-app-browser route is the supported no-ID pattern.
 */
export function walletDeepLink(kind: Exclude<WalletKind, "injected">, pageUrl: string): string {
  const u = new URL(pageUrl);
  u.searchParams.set("autoconnect", "1");
  const target = u.toString();
  switch (kind) {
    case "metamask":
      return `https://metamask.app.link/dapp/${u.host}${u.pathname}${u.search}`;
    case "trust":
      return `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(target)}`;
    case "okx":
      return `https://www.okx.com/download?deeplink=${encodeURIComponent(`okx://wallet/dapp/url?dappUrl=${encodeURIComponent(target)}`)}`;
    case "bitget":
      return `https://bkcode.vip?action=DApp&url=${encodeURIComponent(target)}`;
  }
}

export const WALLET_CONNECT_PROJECT_ID = (process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "").trim();

interface WalletState {
  address: string | null; chainId: number | null; connecting: boolean;
  error: string | null; hasWallet: boolean; onBscTestnet: boolean;
  detected: WalletKind[];
  connect: (kind?: WalletKind) => Promise<string | null>; disconnect: () => void;
  openWalletModal: () => void;
}
const WalletContext = createContext<WalletState | null>(null);
export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasWallet, setHasWallet] = useState(false);
  const [detected, setDetected] = useState<WalletKind[]>([]);
  const bound = useRef<Eip1193Provider | null>(null);
  const autoTried = useRef(false);

  const refreshDetected = useCallback(() => {
    const d = detectedWallets();
    setDetected(d);
    setHasWallet(d.length > 0);
    return d;
  }, []);

  const bind = useCallback((eth: Eip1193Provider) => {
    if (bound.current === eth) return;
    bound.current = eth; setHasWallet(true);
    eth.on?.("accountsChanged", (...a: unknown[]) => setAddress(((a[0] as string[]) ?? [])[0] ?? null));
    eth.on?.("chainChanged", (...a: unknown[]) => setChainId(parseInt(a[0] as string, 16)));
    eth.request({ method: "eth_accounts" }).then((accs) => {
      const list = accs as string[]; if (list?.[0]) setAddress(list[0]);
    }).catch(() => {});
    eth.request({ method: "eth_chainId" }).then((c) => setChainId(parseInt(c as string, 16))).catch(() => {});
  }, []);

  const connect = useCallback(async (kind: WalletKind = "injected"): Promise<string | null> => {
    setError(null);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const eth = getProvider(kind) ?? (kind === "injected" ? undefined : getProvider("injected"));
    if (!eth) {
      setError("No wallet found in this browser. Pick MetaMask, Trust, OKX or Bitget to open CoverMe inside that wallet app — it connects and switches to BSC testnet on arrival.");
      window.dispatchEvent(new Event("coverme:open-wallet-modal"));
      return null;
    }
    bind(eth); setConnecting(true);
    try {
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      const account = accounts?.[0] ?? null;
      if (!account) throw new Error("Wallet returned no account. Unlock your wallet and retry.");
      setAddress(account);
      try {
        await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BSC_TESTNET.hexId }] });
      } catch (err) {
        const code = (err as { code?: number })?.code;
        if (code === 4902) {
          await eth.request({ method: "wallet_addEthereumChain", params: [{ chainId: BSC_TESTNET.hexId, chainName: BSC_TESTNET.name, nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 }, rpcUrls: [BSC_TESTNET.rpcUrl], blockExplorerUrls: [BSC_TESTNET.explorer] }] });
        } else if (code === 4001) {
          setError("Connected, but network switch was rejected. Switch to BSC testnet (chain 97) in your wallet to donate.");
        } else throw err;
      }
      const chainHex = (await eth.request({ method: "eth_chainId" })) as string;
      const cid = parseInt(chainHex, 16); setChainId(cid);
      if (cid !== BSC_TESTNET.id) setError("Connected on the wrong network. Switch to BSC testnet (chain 97) to donate.");
      return account;
    } catch (err) {
      const code = (err as { code?: number })?.code;
      setError(code === 4001 ? "Connection rejected in wallet. Tap Connect wallet and approve to continue."
        : code === -32002 ? "A wallet request is already pending — open your wallet app and approve it, then retry."
        : ((err as { message?: string })?.message ?? "Wallet connection failed. Unlock your wallet and retry."));
      return null;
    } finally { setConnecting(false); }
  }, [bind]);

  useEffect(() => {
    const maybeAutoConnect = () => {
      refreshDetected();
      const eth = getProvider();
      if (eth) bind(eth);
      const wantsAuto =
        new URLSearchParams(window.location.search).get("autoconnect") === "1" ||
        sessionStorage.getItem("coverme-autoconnect") === "1";
      if (wantsAuto && eth && !autoTried.current) {
        autoTried.current = true;
        sessionStorage.removeItem("coverme-autoconnect");
        const u = new URL(window.location.href);
        u.searchParams.delete("autoconnect");
        window.history.replaceState(null, "", u.toString());
        void connect();
      }
    };
    const onAnnounce = (e: Event) => {
      const detail = (e as CustomEvent).detail as { info?: { name?: string; rdns?: string }; provider?: Eip1193Provider };
      if (detail?.provider && !announced.some((a) => a.provider === detail.provider)) {
        announced.push({ name: detail.info?.name ?? "", rdns: detail.info?.rdns ?? "", provider: detail.provider });
      }
      maybeAutoConnect();
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    window.addEventListener("ethereum#initialized", maybeAutoConnect);
    window.addEventListener("pageshow", maybeAutoConnect);
    maybeAutoConnect();
    const t = setTimeout(maybeAutoConnect, 1000);
    return () => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
      window.removeEventListener("ethereum#initialized", maybeAutoConnect);
      window.removeEventListener("pageshow", maybeAutoConnect);
      clearTimeout(t);
    };
  }, [bind, connect, refreshDetected]);

  const disconnect = useCallback(() => { setAddress(null); setChainId(null); setError(null); }, []);
  const openWalletModal = useCallback(() => window.dispatchEvent(new Event("coverme:open-wallet-modal")), []);
  const value = useMemo<WalletState>(() => ({ address, chainId, connecting, error, hasWallet, detected, onBscTestnet: chainId === BSC_TESTNET.id, connect, disconnect, openWalletModal }),
    [address, chainId, connecting, error, hasWallet, detected, connect, disconnect, openWalletModal]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
