# CoverMe — Demo video plan + script (3 minutes)

Status: plan only, not produced yet. Record after live launch proof if
faucet accumulation reaches 2.8 tBNB in time; otherwise use fork-proof
launch footage labelled as fork proof, never presented as live.

Format: 16:9, 1920×1080, ~3:00, real product screens (live site +
BscScan), continuous voiceover, captions, no dead gaps. Voice: clear,
warm, story-first. Show product large, synced to narration.

Links to show on end card:
- Live: https://coverme-psi.vercel.app
- Code: https://github.com/austine900/coverme
- Factory: https://testnet.bscscan.com/address/0xaf12322F3E3CB4F714859eaDb0355502dFDE23Ee
- Launcher: https://testnet.bscscan.com/address/0x1cb55929b90ca5c9E16Bee69f26FE977F270D5aC

## Story arc

Private giving. Public proof. A person needs help but should not have to
broadcast their finances to get it. Donors give anonymously through a
Flap Launcher, the public sees progress and proof, and at the deadline
the beneficiary is paid whatever was raised — no approval gate, no refunds.

## Script (timed)

### 0:00–0:25 — Hook / problem
Screen: landing hero, then pain section.
VO: "When someone raises money for surgery, school, or an emergency,
the whole internet can see the total — and demands scale to the visible
money. Major platforms don't support payouts in many countries, and
public totals invite pressure. CoverMe is private crowdfunding:
private giving, public proof."

### 0:25–0:55 — Create a campaign
Screen: /create wizard, publish, campaign appears on /campaigns.
VO: "Creating a campaign takes a minute: the need, the goal and spending
plan, the beneficiary. Publish, and it is live immediately — no approval,
no verifier queue. Each campaign is a Flap Pool Launch Launcher on BNB
Chain, so private fundraising and anonymous participation are built in,
not bolted on."

### 0:55–1:30 — Donate anonymously
Screen: campaign page, connect wallet modal (mobile deep link), donate
panel, contribute tBNB, % ring moves, no amount/name in donor list.
VO: "Donors connect from mobile — MetaMask, Trust, OKX, Bitget — and
contribute test tBNB to the Launcher. The campaign shows percentage and
donor count only. No amount in the interface, no donor leaderboard, ever.
Honest limit: the transaction value is visible on the explorer, like
every Flap launch; CoverMe hides it everywhere the campaign is read."

### 1:30–1:55 — Dashboard
Screen: connected dashboard, your campaigns, contributions, edit/share.
VO: "Organizers see their own dashboard: their campaigns, contributions,
edit and share. Demo campaigns stay labelled and separate — nothing fake
is presented as real."

### 1:55–2:35 — Flap launch / settle
Screen: Launcher on BscScan, launch transaction (live if funded, else
labelled fork proof), support token, pool, split diagram 55/45.
VO: "When the raise clears Flap's creation floor, the Launcher launches a
support token through Flap's Portal: fifty-five percent seeds the pool,
forty-five percent is the beneficiary payout, and donors can claim
support tokens as a receipt of giving — not an investment promise. If
the floor is not met by the deadline, settle pays the beneficiary
directly. Either way, the beneficiary is paid whatever was raised.
No refunds, no approval gate."

### 2:35–3:00 — Proof + close
Screen: BscScan factory/Launcher txs, README screenshots, end card links.
VO: "The factory and Launcher are live on BSC testnet, the code and
twenty test results are public, and the site is live. CoverMe: private
giving, public proof. Try it at coverme-psi.vercel.app."

## Shot list
1. Landing hero + pain section (live site)
2. Create wizard → publish → listed on /campaigns
3. Mobile wallet modal → connect → BSC testnet switch
4. Donate panel contribute → % ring / donor count, no amount shown
5. Dashboard connected (yours vs labelled demo)
6. BscScan Launcher + contribute tx; launch tx if live, else fork proof labelled
7. 55/45 split graphic (designed, labelled as diagram)
8. End card: live site, repo, BscScan links

## Honesty checklist
- Testnet only, test tBNB, never real money — say it.
- Demo campaigns labelled demo; created campaigns stored in browser in this build.
- Explorer shows tx value/address/timing; UI/events hide amounts.
- Fork footage labelled fork proof if live launch not yet funded.
- No investment promise for support token.
