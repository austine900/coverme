/**
 * Flap Pool Launch integration (BNB Privacy Hackathon — Flap track).
 * Portal: 0x000042108465206185A077Edc3F3fd2b49060000 on BNB Chain +
 * BNB Chain Testnet (docs.flap.sh, Build on Pool Launch Protocol).
 * Campaign flow: Portal.newLauncher(factory, data) -> CoverMeLauncher
 * (private raise, anonymous participation) -> launchTaxTokenV2 support
 * token, raise split milestone-escrow / pool-seed, donors claim support.
 * Zama FHE escrow (lib/zama.ts) remains supporting amount-privacy layer.
 */
export const FLAP_PORTAL = "0x000042108465206185A077Edc3F3fd2b49060000" as const;
export const FLAP_FACTORY = (process.env.NEXT_PUBLIC_FLAP_FACTORY_ADDRESS ?? "").trim();
export const IS_FLAP_LIVE = /^0x[a-fA-F0-9]{40}$/.test(FLAP_FACTORY);

export const flapPortalAbi = [
  { type: "function", name: "newLauncher", stateMutability: "payable",
    inputs: [{ name: "launcherFactory", type: "address" }, { name: "data", type: "bytes" }],
    outputs: [{ name: "launcher", type: "address" }] },
  { type: "function", name: "getLauncher", stateMutability: "view",
    inputs: [{ name: "launcher", type: "address" }],
    outputs: [{ name: "", type: "tuple", components: [{ name: "launcherFactory", type: "address" }] }] },
  { type: "event", name: "FlapNewLauncherCreated",
    inputs: [
      { name: "launcher", type: "address", indexed: false },
      { name: "launcherFactory", type: "address", indexed: false },
      { name: "creator", type: "address", indexed: false },
      { name: "description", type: "string", indexed: false },
    ] },
] as const;

export const coverMeLauncherAbi = [
  { type: "function", name: "contribute", stateMutability: "payable",
    inputs: [{ name: "commitment", type: "bytes32" }], outputs: [] },
  { type: "function", name: "progressBps", stateMutability: "view", inputs: [],
    outputs: [{ name: "", type: "uint256" }] },
  { type: "function", name: "launch", stateMutability: "nonpayable", inputs: [],
    outputs: [{ name: "token", type: "address" }, { name: "pool", type: "address" }] },
  { type: "function", name: "claimSupport", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { type: "function", name: "refund", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { type: "function", name: "description", stateMutability: "view", inputs: [],
    outputs: [{ name: "", type: "string" }] },
] as const;
