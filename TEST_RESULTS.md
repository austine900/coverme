# CoverMe — test results

Redesign run 2026-12-26 (no approval/verifier gate, no donor refund,
deadline payout of whatever was raised, milestones display only).

Command: `cd contracts && forge test -vv`
Compiler: Solc 0.8.27. Result: **20 passed, 0 failed, 0 skipped.**

## Flap rail — CoverMeFlapTest (7 passed)

- testContributeLaunchClaimPayoutNoApproval
- testCreateViaPortalDescription
- testFactoryPortalOnly
- testLaunchBeforeTargetReverts
- testSettleBeforeDeadlineReverts
- testSettleBelowFloorPaysBeneficiaryNoRefund — deadline settle below the
  Flap creation floor pays the whole balance directly to the beneficiary;
  donor balance unchanged (no refund path exists)
- testSettleBelowTargetAboveFloorLaunchesAndPays — below target but above
  floor: settle launches the Flap token and pays the escrow to beneficiary

## Zama supporting layer — CoverMeTest (13 passed)

- test_cancel_onlyBeforeDonations
- test_claimPayout_goalMissedPaysBeneficiaryNoRefund — 300 of 1000 goal:
  beneficiary receives all 300 after deadline, donor not refunded
- test_claimPayout_overGoalPaysAllRaised
- test_createCampaign_revertsOnBadMilestones
- test_createCampaign_revertsOnPastDeadlineAndZeroGoal
- test_createCampaign_storesPublicFields
- test_donate_clampsToDonorBalance
- test_donate_encryptedTotalAndContribution
- test_donate_liveImmediatelyNoApproval — donations accepted immediately,
  no approval/verification step
- test_donate_revertsAfterDeadline
- test_donate_strangerCannotDecryptTotal
- test_donate_withoutOperatorApprovalReverts
- test_milestoneThreshold_publicBoolOnly — milestones are a public spending
  plan / threshold display, never a payout gate

Note: earlier 23-test results covered the superseded verifier/refund model
and no longer apply. Live BSC testnet Launcher still runs the old contract;
redeploy required (see README) — not done in this change.
