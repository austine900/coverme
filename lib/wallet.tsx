"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BSC_TESTNET } from "./abi";

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
  providers?: Eip1193Provider[];
  isMetaMask?: boolean;
}
declare global { interface Window { ethereum?: Eip1193Provider } }

let discovered: Eip1193Provider | null = null;
export function getProvider(): Eip1193Provider | undefined {
  if (typeof window === "undefined") return undefined;
  if (discovered) return discovered;
  const eth = window.ethereum;
  if (!eth) return undefined;
  if (eth.providers?.length) return eth.providers.find((p) => p.isMetaMask) ?? eth.providers[0];
  return eth;
}

interface WalletState {
  address: string | null; chainId: number | null; connecting: boolean;
  error: string | null; hasWallet: boolean; onBscTestnet: boolean;
  connect: () => Promise<string | null>; disconnect: () => void;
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
  const bound = useRef<Eip1193Provider | null>(null);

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

  useEffect(() => {
    const onAnnounce = (e: Event) => {
      const detail = (e as CustomEvent).detail as { provider?: Eip1193Provider };
      if (detail?.provider && !discovered) { discovered = detail.provider; bind(detail.provider); }
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const eth = getProvider(); if (eth) bind(eth);
    const onInit = () => { const p = getProvider(); if (p) bind(p); };
    window.addEventListener("ethereum#initialized", onInit);
    const t = setTimeout(onInit, 1000);
    return () => { window.removeEventListener("eip6963:announceProvider", onAnnounce); window.removeEventListener("ethereum#initialized", onInit); clearTimeout(t); };
  }, [bind]);

  const connect = useCallback(async (): Promise<string | null> => {
    setError(null);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const eth = getProvider();
    if (!eth) {
      setError("No wallet found in this browser. On mobile, open this page inside MetaMask / Trust Wallet browser, or tap Open in MetaMask. Desktop: install MetaMask, then retry.");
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

  const disconnect = useCallback(() => { setAddress(null); setChainId(null); setError(null); }, []);
  const value = useMemo<WalletState>(() => ({ address, chainId, connecting, error, hasWallet, onBscTestnet: chainId === BSC_TESTNET.id, connect, disconnect }),
    [address, chainId, connecting, error, hasWallet, connect, disconnect]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
