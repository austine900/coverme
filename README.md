# CoverMe — Private giving. Public proof.

Private crowdfunding on BNB Chain, built for the BNB Chain Privacy
Hackathon (**Flap track** — Privacy-Powered Token Launches). Each campaign
is a Flap Pool Launch Launcher; Zama FHE escrow is the supporting
amount-privacy layer, labelled as such. Donors give without exposing amount or
identity. Recipients raise without exposing the exact total or their
documents. Campaigns go live immediately — no approval, no verifier.
Milestones are a public spending plan (display only, never a payout gate).
At the deadline the beneficiary is paid whatever was raised, goal met or
not: launch split if the Flap creation floor is met, direct payout if not.
No donor refunds.

**Try it:** [coverme-psi.vercel.app](https://coverme-psi.vercel.app) ·
**Code:** [github.com/austine900/coverme](https://github.com/austine900/coverme) ·
**Hackathon:** [BNB Chain Privacy Hackathon on HackQuest](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) ·
**Flap docs:** [Pool Launch mechanism](https://docs.flap.sh/en/flap/v2/developers/pool-launch/basic-and-mechanism)

![CoverMe landing page — private giving, public proof](docs/landing.png)

*The landing page: what CoverMe is, and the private-giving idea in one screen.*

Onchain, on BSC testnet: the
[factory](https://testnet.bscscan.com/address/0xaf12322F3E3CB4F714859eaDb0355502dFDE23Ee)
and the current
[Launcher](https://testnet.bscscan.com/address/0x1cb55929b90ca5c9E16Bee69f26FE977F270D5aC)
are public on BscScan — transaction links are in
[Live BSC testnet proof](#live-bsc-testnet-proof-2026-12-26) below.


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
| `/` | Landing: hero, pain, how it works (live immediately, deadline payout), sees-vs-hidden, spending-plan milestones, demo campaigns, why BNB/Flap, FAQ |
| `/campaigns` | Explore with search + category filter. Campaigns you create are listed here publicly right away (stored in this browser in this build); seeded examples are labelled demos. Cards show % / donor count / milestones only |
| `/campaign/[id]` | Story, live badge, % ring, spending-plan timeline, sees-vs-hidden, share, donate panel (no-refund policy stated) |
| `/create` | 4-step wizard: need → goal & spending plan → beneficiary/payout → preview. Publish = live immediately, saved under connected wallet (local record) |
| `/dashboard` | Connected wallet: your campaigns (view / edit / share / delete) + contributions by address, live Launcher chain state; demo campaigns separate + labelled below |
| `/demo` | 60-second guided loop, no wallet needed |
| `/privacy` | FHE explainer, privacy matrix, honest limits |
| `/receipt/[id]` | Private donor receipt, selective share (share text never includes the amount) |

Organizers manage everything from their own dashboard — the campaigns they
created (view, edit, share, delete) and their contributions, read by
connected wallet address, with demo campaigns kept separate and labelled.

![CoverMe dashboard with your campaigns](docs/dashboard.png)

*Your dashboard after connecting: your campaigns and contributions, not the
demo set.*

![A CoverMe campaign page with its donate panel](docs/campaign.png)

*A campaign page: the story and public progress on one side, the private
donate panel on the other — percentage and donor count are public, amounts
never are.*

![Starting a CoverMe campaign — live immediately, no approval](docs/create.png)

*Creating a campaign: four short steps, live the moment you publish.*

![The 60-second CoverMe demo](docs/demo.png)

*The guided demo: create, donate anonymously, dashboard — wallet optional,
live Launcher proof on the same screen.*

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
     (`lib/wallet.tsx`, `window.ethereum`). On mobile, Connect opens a
     wallet picker — MetaMask, Trust, OKX or Bitget — and deep-links into
     that wallet's in-app browser, where CoverMe loads and asks to approve
     the connection on BSC testnet.

     ![Wallet options on mobile](docs/mobile-wallet.png)

     *Connecting on mobile: pick a wallet and CoverMe opens inside it.*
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
- **No approval = organizer trust.** Campaigns live immediately, no
  verifier; deadline payout whatever raised, no refunds. Donors judge the
  organizer themselves. Milestones are transparency, not a gate.
- **No card/bank on-ramp in the MVP** — donors need stablecoins. Biggest
  adoption gap.
- **Relayer latency:** FHE encrypt/decrypt round-trips can be slower than
  a plain transfer; the UI shows each step.
- Create wizard campaign records + receipts are **local browser state**
  keyed by wallet address — no backend. Dashboard reads them by connected
  address plus live Launcher chain state.

## QA

`qa/` contains desktop + mobile screenshots of landing, campaign and demo
pages, captured with Playwright (Chromium) against a production build.
Regenerate with the app running on port 3100: `pnpm shots`.

## Flap track integration (BNB Privacy Hackathon)
CoverMe switched Zama -> Flap track 2026-12-26 (gallery: Flap 32 projects, none crowdfunding; Zama 142, many analogues).
Each campaign is a Flap Pool Launch **Launcher**: `Portal.newLauncher(factory, data)` creates `CoverMeLauncher`, donors contribute with anonymous participation (commitment receipt, no amount in events/UI), target met -> `launchTaxTokenV2` launches support token, raise splits 45% beneficiary payout / 55% pool seed and 90% of supply into pool / 10% donor reserve (configurable `poolBps`/`poolTokenBps`, floor redesign 2026-12-26), donors claim support tokens pro-rata, tax MARKETING slot to beneficiary. Deadline below target: `settle()` launches if creation floor met (then payout escrow to beneficiary), else direct payout of all raised. No refunds, no approval; milestones display only. Zama FHE escrow remains supporting amount-privacy layer, labelled. Portal `0x000042108465206185A077Edc3F3fd2b49060000` (BNB + BSC testnet). Contracts: `contracts/contracts/flap/`, frontend `lib/flap.ts` (`NEXT_PUBLIC_FLAP_FACTORY_ADDRESS` enables live). Honest limits: Flap BNB tx value/address/timing public; creation floor may block small launches; mainnet factory needs Flap audit/enablement.


## Flap creation floor — redesigned from 8.33 to ~2.53 tBNB raise

Flap Pool Launch docs (Basic Mechanism → Graduation):
https://docs.flap.sh/en/flap/v2/developers/pool-launch/basic-and-mechanism

> `creationFloor = $750 × multiplier × totalSupply / poolToken`;
> launch allowed ⇔ `quoteUsd ≥ creationFloor` (otherwise `LaunchLiquidityTooLow`).
> The floor is checked **once, inside the launch transaction**, against the
> pool quote at launch. Contributions accumulate in the Launcher over days;
> no single contribution needs to hold the full amount. (Correction,
> 2026-12-26: an earlier version of this section wrongly framed the full
> amount as a single-transaction requirement.)

`multiplier` is 1 unless Flap agrees a lower one during factory audit, so
the levers we control are `poolToken` share of supply and `poolBps` share
of raise seeding the pool. Required raise at BNB oracle ~$600:

| Params (poolBps / poolTokenBps) | Pool quote needed | Raise needed | Escrow |
|---|---|---|---|
| 3000 / 5000 (old) | 2.50 tBNB ($1,500) | 8.33 tBNB | 70% |
| **5500 / 9000 (new default)** | **1.39 tBNB ($833)** | **2.53 tBNB** | **45%** |
| 5000 / 9000 | 1.39 tBNB | 2.78 tBNB | 50% |
| 6000 / 9500 | 1.32 tBNB ($789) | 2.19 tBNB | 40% |

New default keeps beneficiary payout meaningful (45% of raise; 1.26 tBNB on
the 2.8 tBNB demo target) and a 10% donor support-token reserve, while
cutting required raise ~3.3×. Trade-off stated honestly: more of each
donation seeds pool liquidity and less reaches the beneficiary directly;
campaigns can choose other splits in config (poolTokenBps 1000–9500).
Fork proof at new params (target 2.8 tBNB, real Portal code, previous contract version):
`contracts/flap-fork-proof.json` — launch succeeded, payout escrow 1.26 tBNB,
reserve 100,000 COVER. Graduation floor is 2× creation floor, so this
launch would be allowed but stay "New", not "Graduated" — stated, not hidden.

## Live BSC testnet proof (2026-12-26)

Current contracts are the no-refund / no-approval redesign: beneficiary
paid whatever was raised at the deadline, milestones display only,
deep-link in-app-browser wallet connect only.

Wallet `0xf502eeE4AC6412907cb3ddAd28F1f775777913A8`.
Partial live proof — factory + Launcher + first contribution; launch after
accumulation to the 2.8 tBNB target (deadline 14 days from creation):

- Factory `0xaf12322F3E3CB4F714859eaDb0355502dFDE23Ee`
  https://testnet.bscscan.com/tx/0x0ae8647501bd3a8004d571a52af8dc15c1a6f4f2b06ebf76a1d3b731a58920e7
- Launcher `0x1cb55929b90ca5c9E16Bee69f26FE977F270D5aC` via Portal `newLauncher`
  https://testnet.bscscan.com/tx/0xe6eab9012c02df9389dffabf6bee0274eb38ce5d51ac3b45bc9115d7fc34496a
- Contribute 0.01 tBNB (progress 35 bps, donorCount 1): raised 0.01/2.8 tBNB
  https://testnet.bscscan.com/tx/0x09c11060970813309d024b8c75abf34ce02c5709a2794165ca052d1b711b37bc
- Predicted support token `0x26d2387B57C3a4E49Ab3aE4517606fa76Fd87777` (ends 7777)
- Raw: `contracts/flap-proof.json`.
- Still needed: +2.79 tBNB accumulated before launch clears the Flap
  creation floor (contributions accumulate over days; floor checked at launch).

Previous Launcher `0xAbD68c3729e35Eb80601aFCF481FF301ef2a10B8`
(factory `0xb11863659f08533A5Dc8B5c2252fBF558e11BC4C`, 0.25/2.8 tBNB raised)
runs the earlier verifier/refund contract and stays under those old rules;
its proof is preserved in `contracts/flap-proof-old-launcher.json`.
Do not accumulate into it expecting new behaviour.
