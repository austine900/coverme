/**
 * Minimal ABI for the CoverMe escrow contract (BSC testnet, chain 97).
 *
 * IMPORTANT: the contracts live in a separate workstream (contracts/).
 * This ABI is the frontend's expected interface and aligned with contracts/contracts/CoverMe.sol donate(uint256,externalEuint64,bytes) before NEXT_PUBLIC_COVERME_ADDRESS is set.
 * Amounts are Zama FHE-encrypted in the browser: `amountHandle` is the
 * external euint64 handle and `inputProof` the relayer input proof.
 */
export const coverMeAbi = [
  {
    type: "function",
    name: "donate",
    stateMutability: "nonpayable",
    inputs: [
      { name: "campaignId", type: "uint256" },
      { name: "amountHandle", type: "bytes32" },
      { name: "inputProof", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "campaignProgress",
    stateMutability: "view",
    inputs: [{ name: "campaignId", type: "uint256" }],
    outputs: [
      { name: "percent", type: "uint256" },
      { name: "donorCount", type: "uint256" },
    ],
  },
  {
    type: "event",
    name: "DonationReceived",
    inputs: [
      { name: "campaignId", type: "uint256", indexed: true },
      { name: "donorCount", type: "uint256", indexed: false },
    ],
  },
] as const;

export const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_COVERME_ADDRESS ?? "").trim();

/** True only when a real contract address is configured. Otherwise the app
 *  runs in clearly-labelled demo/simulation mode and sends no transaction. */
export const IS_LIVE_CONTRACT = /^0x[a-fA-F0-9]{40}$/.test(CONTRACT_ADDRESS);

export const BSC_TESTNET = {
  id: 97,
  hexId: "0x61",
  name: "BNB Smart Chain Testnet",
  rpcUrl:
    process.env.NEXT_PUBLIC_BSC_TESTNET_RPC ??
    "https://data-seed-prebsc-1-s1.binance.org:8545",
  explorer: "https://testnet.bscscan.com",
} as const;
