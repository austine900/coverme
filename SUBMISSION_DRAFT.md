# CoverMe — X post + HackQuest submission draft

Deadline: Jan 15, 2027, 23:59 UTC. Track: Flap — Privacy-Powered Token
Launches ($5,000). Do not submit until demo video link exists and X post
is live. Replace bracketed items before posting/submitting.

## X post (copy-ready)

Private giving. Public proof. 🛡️

CoverMe is private crowdfunding on BNB Chain for the @BNBChain Privacy
Hackathon (Flap track).

Campaigns go live immediately — no approval. Donors give anonymously
through a Flap Launcher: the public sees % and proof, never amounts or a
donor leaderboard. At the deadline, the beneficiary is paid whatever was
raised. No refunds, no verifier gate.

Live on BSC testnet 👇
🌐 https://coverme-psi.vercel.app
💻 https://github.com/austine900/coverme
🎥 [demo video link]

Built with Flap Pool Launch: private fundraising, anonymous participation,
support-token receipt for donors.

#BNBChain #Privacy #Flap

[Attach demo video or landing screenshot. Verify handles/hashtags against
official hackathon post before posting.]

### Optional thread (if posting a thread instead)
1/ The problem: public crowdfunding totals invite pressure, and major
platforms don't support payouts in many countries. CoverMe lets people
raise without broadcasting their finances.
2/ Each campaign is a Flap Launcher. Donate anonymously, public sees %
+ donor count only. No leaderboard, ever.
3/ Deadline settle: launch split if Flap floor met (55% pool / 45%
beneficiary), direct payout if not. Beneficiary paid whatever raised.
4/ Live site, public code, BSC testnet proof in README. Links above.

## HackQuest submission fields (draft)

- Project name: CoverMe
- Track: Flap — Privacy-Powered Token Launches
- One-liner: Private crowdfunding on BNB Chain — anonymous donors,
  public proof, beneficiary paid whatever was raised.
- Codebase: https://github.com/austine900/coverme
- Live app: https://coverme-psi.vercel.app
- X post: [link after posting]
- Video pitch: [link after recording, ~3 min, see DEMO_VIDEO_PLAN.md]

### Description
CoverMe is private crowdfunding built for the Flap track. Each campaign
is a Flap Pool Launch Launcher created through the Flap Portal on BSC
testnet. Campaigns go live immediately with no approval or verifier.
Donors contribute anonymously — the campaign interface and events show
percentage progress and donor count, never amounts, and there is no donor
leaderboard. Milestones are a public spending plan, display only.

At the deadline, settle() pays the beneficiary whatever was raised, goal
met or not, with no donor refunds: if the raise clears Flap's creation
floor, the Launcher launches a support token (55% of raise seeds the
pool, 45% beneficiary payout, 90% of supply in pool, 10% donor reserve;
donors claim support tokens as a giving receipt, no investment promise);
below the floor, the full balance is paid directly to the beneficiary.

Live proof (BSC testnet): factory
0xaf12322F3E3CB4F714859eaDb0355502dFDE23Ee, Launcher
0x1cb55929b90ca5c9E16Bee69f26FE977F270D5aC (0.01/2.8 tBNB raised so far;
accumulating faucet tBNB toward launch — contributions accumulate over
days and the creation floor is checked once at launch). Transaction
links and screenshots are in the README. Contract tests: 20/20 passing
(TEST_RESULTS.md). Zama FHE escrow is a supporting amount-privacy layer,
labelled as such; Flap is the primary track integration.

Honest limits: testnet only (test tBNB, never real money); Flap
transaction value/address/timing are public on the explorer while UI and
events hide amounts; no approval means organizer trust is stated plainly;
created campaigns are stored in the browser in this build until onchain
listing is wired; demo campaigns are labelled demos.

### What stays private / who can see / how to verify (Flap requirement)
- Private: donor identity and amount in campaign UI, donor list, events;
  exact total beyond % progress; beneficiary documents.
- Public: % progress, donor count, spending-plan milestones, contract
  code, factory/Launcher addresses, launch/settle transactions.
- Verify: BscScan factory + Launcher, public repo + tests, live site
  donate flow on BSC testnet.

## Pre-submit checklist
- [ ] Faucet accumulation to 2.8 tBNB, live launch/claim/payout txs in README
- [ ] Demo video recorded + uploaded, link inserted above
- [ ] X post live, link inserted above
- [ ] HackQuest account, Flap track selected
- [ ] MetaMask blocklist removal status checked (issue #327371)
- [ ] README addresses match lib/flap.ts defaults / Vercel env updated
