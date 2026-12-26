# CoverMe — Private giving. Public proof.

Private crowdfunding on BNB Chain, built for the BNB Chain Privacy
Hackathon (**Flap track** — Privacy-Powered Token Launches). Each campaign
is a Flap Pool Launch Launcher; Zama FHE escrow is the supporting
amount-privacy layer, labelled as such. Donors give without exposing amount or
identity. Recipients raise without exposing the exact total or their
documents. Everyone can verify goal progress (%), donor count, milestones
and proof of spend. Funds sit in milestone escrow and pay the institution
(hospital/school/supplier) directly where possible; donors choose
refund-if-missed at donate time.

This repo contains the **frontend** (Next.js, repo root) and the
**contracts** (`contracts/`): Flap Launcher/factory in
`contracts/contracts/flap/`, Zama FHE escrow in `contracts/contracts/CoverMe.sol`,
deployment/proof script `contracts/scripts/flap-live-proof.ts`, tests in
`contracts/test/foundry/`. Test output: [TEST_RESULTS.md](TEST_RESULTS.md).
Fork proof against the real Flap Portal: `contracts/flap-fork-proof.json`
(BSC testnet fork — live testnet run pending tBNB funding, see below).

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # production build (must pass)
pnpm start
pnpm shots      # QA screenshots into qa/ (needs the app running on :3100)
```

Stack: Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 +
framer-motion + Lucide icons + viem. Fonts: Fraunces (display serif) +
Inter via `next/font`.

## Pages

| Route | What it is |
|---|---|
| `/` | Landing: hero with interactive encrypt-your-donation card (slider → amount ciphers, public % moves), pain, how it works, sees-vs-hidden, milestone escrow, demo campaigns, why BNB/Flap, FAQ |
| `/campaigns` | Explore with search + category filter. Cards show % / donor count / milestones only |
| `/campaign/[id]` | Story, verified badge, animated % ring, milestone timeline, sees-vs-hidden, share (incl. WhatsApp), donate panel with privacy preview |
| `/create` | 4-step wizard: need → goal & milestone builder (shares must total 100%) → beneficiary/evidence → preview + privacy check. Local state only |
| `/dashboard` | Organizer view (selective-decrypt exact aggregate, milestone release request) + verifier queue (approve/reject). Demo data, labelled |
| `/demo` | Judge mode: 60-second guided loop, no wallet needed |
| `/privacy` | FHE explainer, privacy matrix, honest limits |
| `/receipt/[id]` | Private donor receipt, selective share (share text never includes the amount) |

## Demo mode vs live mode (read this)

- **Default (no env): demo mode.** The three campaigns are labelled DEMO
  with seeded progress — not real people or money. Donations are local
  simulations: they update the public % / donor count in your browser
  (`localStorage`) and issue a private receipt stored only on your device.
  No wallet, no transaction. The UI says "Demo simulation" wherever this
  happens.
- **Live mode:** set `NEXT_PUBLIC_COVERME_ADDRESS` to the deployed CoverMe
  escrow contract on **BSC testnet (chain 97)** (see `.env.example`). The
  donate flow then:
  1. Connects the browser wallet and switches/adds BSC testnet
     (`lib/wallet.tsx`, `window.ethereum`).
  2. Encrypts the amount in-browser via the Zama relayer SDK
     (`lib/zama.ts` — documented code path).
  3. Calls `donate(campaignId, amountHandle, inputProof)`
     via viem (`lib/abi.ts`).

### Integration checklist before enabling live mode

1. Deploy the escrow contract (separate `contracts/` workstream) and set
   `NEXT_PUBLIC_COVERME_ADDRESS`.
2. Align `lib/abi.ts` with the deployed contract's real ABI.
3. Install the Zama relayer SDK (`@zama-fhe/relayer-sdk`) and confirm the
   BSC FHE config export name against Zama's BSC testnet docs.
   `lib/zama.ts` loads it dynamically; if it is missing, live donate
   **fails loudly** — it never sends plaintext and never fakes success.
4. Confirm the confidential token's decimals (the frontend currently
   assumes a 6-decimal cUSDT-style mock in `DonatePanel`).

## Honesty rules baked into the UI

- No public donor amounts anywhere. No donor leaderboard. Ever.
- Public progress is **percentage + donor count + milestones only**; the
  exact total is encrypted (goal itself is public by design).
- Demo campaigns/data are labelled DEMO; no fake stats, no fake photos of
  people (campaign art is abstract gradient + monogram).
- Testnet only. No mainnet or real-money claims. No card on-ramp promise.
- NGN figures are labelled estimates.

## Honest limits

- **Addresses and timing are public onchain.** FHE hides amounts, not
  metadata. CoverMe does not claim anonymity against chain analysis.
- **Verifier trust remains.** A named verifier checks evidence privately
  (MVP); escrow + direct-to-institution payout + proof hashes reduce that
  trust, they don't eliminate it. Roadmap: institution attestation.
- **No card/bank on-ramp in the MVP** — donors need stablecoins. Biggest
  adoption gap.
- **Relayer latency:** FHE encrypt/decrypt round-trips can be slower than
  a plain transfer; the UI shows each step.
- Create wizard, dashboard and verifier queue are **local demo state** —
  no backend, no uploads leave the device (evidence picker shows the file
  name only).

## QA

`qa/` contains desktop + mobile screenshots of landing, campaign and demo
pages, captured with Playwright (Chromium) against a production build.
Regenerate with the app running on port 3100: `pnpm shots`.

## Flap track integration (BNB Privacy Hackathon)
CoverMe switched Zama -> Flap track 2026-12-26 (gallery: Flap 32 projects, none crowdfunding; Zama 142, many analogues).
Each campaign is a Flap Pool Launch **Launcher**: `Portal.newLauncher(factory, data)` creates `CoverMeLauncher`, donors contribute with anonymous participation (commitment receipt, no amount in events/UI), target met -> `launchTaxTokenV2` launches support token, raise splits 70% milestone escrow / 30% pool seed (configurable), donors claim support tokens pro-rata, tax MARKETING slot to beneficiary, missed goal = full refund. Zama FHE escrow remains supporting amount-privacy layer, labelled. Portal `0x000042108465206185A077Edc3F3fd2b49060000` (BNB + BSC testnet). Contracts: `contracts/contracts/flap/`, frontend `lib/flap.ts` (`NEXT_PUBLIC_FLAP_FACTORY_ADDRESS` enables live). Honest limits: Flap BNB tx value/address/timing public; creation floor may block small launches; mainnet factory needs Flap audit/enablement.


## Flap creation floor — why the live proof needs 10.1 tBNB in one run

Flap Pool Launch docs (Basic Mechanism → Graduation):
https://docs.flap.sh/en/flap/v2/developers/pool-launch/basic-and-mechanism#build-your-own-launch-page-launcher-and-launcher-factory

> `creationFloor = $750 × multiplier × totalSupply / poolToken`;
> launch allowed ⇔ `quoteUsd ≥ creationFloor` (otherwise `LaunchLiquidityTooLow`).

CoverMe puts 50% of supply in the pool (`poolToken = totalSupply / 2`), so
creation floor = $750 × 2 = **$1,500 of pool quote**. At the testnet BNB
oracle price observed in our fork proof (~$600), `poolQuote` must be
**2.5 tBNB**. CoverMe seeds 30% of the raise into the pool (70% milestone
escrow), so the single campaign contribution must exceed 2.5 / 0.30 =
**8.333 tBNB** in one launch run; we test with 10 tBNB + gas = 10.1 tBNB.
Below that, `launchTaxTokenV2` reverts `LaunchLiquidityTooLow` (decoded in
fork proof: `LaunchLiquidityTooLow($360, $1500)` at 0.6 BNB poolQuote).
Daily faucet amounts (0.1–0.3 tBNB/day) cannot reach this before the
Jan 15, 2027 hackathon deadline, hence the lump-sum tBNB grant request.
