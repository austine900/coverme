# CoverMe contract test results

Run: `cd contracts && forge test -vv` on 2026-12-26 (Foundry, FHEVM cleartext + mock Flap Portal).

```
No files changed, compilation skipped

Ran 5 tests for test/foundry/CoverMeFlap.t.sol:CoverMeFlapTest
[PASS] testContributeLaunchClaimMilestone() (gas: 3076207)
[PASS] testCreateViaPortalDescription() (gas: 2255765)
[PASS] testFactoryPortalOnly() (gas: 47268)
[PASS] testLaunchBeforeTargetReverts() (gas: 2249417)
[PASS] testRefundIfMissed() (gas: 2437033)
Suite result: ok. 5 passed; 0 failed; 0 skipped; finished in 23.53ms (6.29ms CPU time)

Ran 18 tests for test/foundry/CoverMe.t.sol:CoverMeTest
[PASS] test_cancel_onlyBeforeDonations() (gas: 1546202)
[PASS] test_createCampaign_revertsOnBadMilestones() (gas: 43968)
[PASS] test_createCampaign_revertsOnPastDeadlineAndZeroGoal() (gas: 69339)
[PASS] test_createCampaign_storesPublicFields() (gas: 314074)
[PASS] test_donate_clampsToDonorBalance() (gas: 1197965)
[PASS] test_donate_encryptedTotalAndContribution() (gas: 2628283)
[PASS] test_donate_revertsAfterDeadlineAndWhenFrozen() (gas: 543082)
[PASS] test_donate_revertsBeforeVerification() (gas: 474696)
[PASS] test_donate_strangerCannotDecryptTotal() (gas: 1420052)
[PASS] test_donate_withoutOperatorApprovalReverts() (gas: 550329)
[PASS] test_freeze_blocksReleaseAndRefund() (gas: 1536175)
[PASS] test_markFailed_ownerAfterGraceOnly() (gas: 384201)
[PASS] test_milestoneThreshold_publicBoolOnly() (gas: 2596868)
[PASS] test_refund_fullWhenGoalMissed() (gas: 3440550)
[PASS] test_refund_partialAfterMilestoneReleased() (gas: 2693634)
[PASS] test_releaseMilestone_outOfOrderReverts() (gas: 1481798)
[PASS] test_releaseMilestone_paysBeneficiaryEncrypted() (gas: 3544175)
[PASS] test_verifyCampaign_onlyVerifier() (gas: 288872)
Suite result: ok. 18 passed; 0 failed; 0 skipped; finished in 825.33ms (2.89s CPU time)

Ran 2 test suites in 826.85ms (848.86ms CPU time): 23 tests passed, 0 failed, 0 skipped (23 total tests)
```

Summary: **23 tests passed, 0 failed, 0 skipped** (18 Zama FHE escrow + 5 Flap Launcher).

Note: Flap tests run against a mock Portal implementing documented Flap behaviour; the full journey was additionally proven on a BSC testnet fork against the real Portal code (see contracts/flap-fork-proof.json). Live testnet run pending tBNB funding.
