"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { BSC_TESTNET } from "./abi";

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

interface WalletState {
  address: string | null;
  chainId: number | null;
  connecting: boolean;
  error: string | null;
  hasWallet: boolean;
  onBscTestnet: boolean;
  connect: () => Promise<string | null>;
  disconnect: () => void;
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

  useEffect(() => {
    setHasWallet(typeof window !== "undefined" && !!window.ethereum);
    const eth = window.ethereum;
    if (!eth?.on) return;
    const onAccounts = (...args: unknown[]) => {
      const accounts = args[0] as string[];
      setAddress(accounts?.[0] ?? null);
    };
    const onChain = (...args: unknown[]) => {
      setChainId(parseInt(args[0] as string, 16));
    };
    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  const ensureBscTestnet = useCallback(async (eth: Eip1193Provider) => {
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BSC_TESTNET.hexId }],
      });
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 4902) {
        // Chain not added yet — add BSC testnet, then it becomes active.
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: BSC_TESTNET.hexId,
              chainName: BSC_TESTNET.name,
              nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
              rpcUrls: [BSC_TESTNET.rpcUrl],
              blockExplorerUrls: [BSC_TESTNET.explorer],
            },
          ],
        });
      } else {
        throw err;
      }
    }
  }, []);

  const connect = useCallback(async (): Promise<string | null> => {
    setError(null);
    const eth = typeof window !== "undefined" ? window.ethereum : undefined;
    if (!eth) {
      setError(
        "No browser wallet found. Install MetaMask (or open in a wallet browser), or use Demo mode — no wallet needed.",
      );
      return null;
    }
    setConnecting(true);
    try {
      const accounts = (await eth.request({
        method: "eth_requestAccounts",
      })) as string[];
      const account = accounts?.[0] ?? null;
      await ensureBscTestnet(eth);
      const chainHex = (await eth.request({ method: "eth_chainId" })) as string;
      setChainId(parseInt(chainHex, 16));
      setAddress(account);
      return account;
    } catch (err) {
      const message =
        (err as { message?: string })?.message ?? "Wallet connection was rejected.";
      setError(message);
      return null;
    } finally {
      setConnecting(false);
    }
  }, [ensureBscTestnet]);

  const disconnect = useCallback(() => {
    // Browser wallets have no true disconnect; forget locally.
    setAddress(null);
    setChainId(null);
    setError(null);
  }, []);

  const value = useMemo<WalletState>(
    () => ({
      address,
      chainId,
      connecting,
      error,
      hasWallet,
      onBscTestnet: chainId === BSC_TESTNET.id,
      connect,
      disconnect,
    }),
    [address, chainId, connecting, error, hasWallet, connect, disconnect],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
