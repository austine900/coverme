/**
 * Zama FHE encryption path for donations.
 * ============================================================================
 * HOW IT WORKS (production path, BSC testnet chain 97):
 *
 * 1. The donor types an amount in the browser. It is NEVER sent in plaintext.
 * 2. The Zama relayer SDK encrypts it client-side into an external euint64
 *    handle + input proof, bound to (contract address, donor address):
 *
 *      import { createInstance, ZamaBscConfig } from "@zama-fhe/relayer-sdk";
 *      const fhe = await createInstance({ ...ZamaBscConfig, network: rpc });
 *      const input = fhe.createEncryptedInput(contractAddress, donorAddress);
 *      input.add64(amountInSmallestUnit);
 *      const { handles, inputProof } = await input.encrypt();
 *
 *    (Exact SDK package/config names must be confirmed against the Zama
 *    BSC testnet docs at integration time — the FHEVM-on-BSC config is new.
 *    The shape above follows the documented relayer-sdk flow.)
 * 3. viem calls `donate(campaignId, handles[0], inputProof)`.
 *    The contract FHE-adds the encrypted amount to the encrypted campaign
 *    total and checks milestone thresholds on ciphertext. The chain sees a
 *    transaction from an address at a time — never the amount.
 * 4. Only the public percentage / donor count are decrypted for display;
 *    the organizer can selectively decrypt the exact aggregate.
 *
 * CURRENT STATE (honest):
 * - The relayer SDK is intentionally NOT a dependency yet. It is loaded
 *   dynamically below so the app builds and runs without it.
 * - If NEXT_PUBLIC_COVERME_ADDRESS is unset, the UI runs in clearly-labelled
 *   DEMO mode: no encryption, no transaction, local simulation only.
 * - If the address IS set but the SDK is not installed, donate fails loudly
 *   with an explanatory error. It never silently falls back to plaintext
 *   or to a fake success.
 */

export interface EncryptedAmount {
  handle: `0x${string}`;
  inputProof: `0x${string}`;
}

interface RelayerSdkModule {
  createInstance: (config: Record<string, unknown>) => Promise<{
    createEncryptedInput: (
      contractAddress: string,
      userAddress: string,
    ) => {
      add64: (value: bigint) => void;
      encrypt: () => Promise<{ handles: Uint8Array[]; inputProof: Uint8Array }>;
    };
  }>;
  ZamaBscConfig?: Record<string, unknown>;
  SepoliaConfig?: Record<string, unknown>;
}

function toHex(bytes: Uint8Array): `0x${string}` {
  return `0x${Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")}` as `0x${string}`;
}

/**
 * Encrypt a donation amount (in the token's smallest unit) for the CoverMe
 * contract. Throws with a clear message if the relayer SDK is unavailable —
 * callers must surface that error, never send the amount in plaintext.
 */
export async function encryptDonationAmount(params: {
  contractAddress: string;
  donorAddress: string;
  amountSmallestUnit: bigint;
  rpcUrl: string;
}): Promise<EncryptedAmount> {
  const specifier: string = "@zama-fhe/relayer-sdk";
  let sdk: RelayerSdkModule;
  try {
    // webpackIgnore: optional runtime dependency, resolved only in live mode.
    sdk = (await import(/* webpackIgnore: true */ specifier)) as RelayerSdkModule;
  } catch {
    throw new Error(
      "Zama relayer SDK is not installed, so the amount cannot be encrypted. " +
        "Install @zama-fhe/relayer-sdk and align lib/abi.ts with the deployed " +
        "contract before enabling live donations. No transaction was sent.",
    );
  }

  const baseConfig = sdk.ZamaBscConfig ?? sdk.SepoliaConfig;
  if (!baseConfig) {
    throw new Error(
      "Relayer SDK loaded but exposes no BSC FHE config (ZamaBscConfig). " +
        "Check the SDK version against Zama's BSC testnet docs. No transaction was sent.",
    );
  }

  const fhe = await sdk.createInstance({ ...baseConfig, network: params.rpcUrl });
  const input = fhe.createEncryptedInput(params.contractAddress, params.donorAddress);
  input.add64(params.amountSmallestUnit);
  const { handles, inputProof } = await input.encrypt();
  if (!handles?.[0] || !inputProof) {
    throw new Error("Encryption returned no handle/proof. No transaction was sent.");
  }
  return { handle: toHex(handles[0]), inputProof: toHex(inputProof) };
}
