// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {ebool, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {CoverMe} from "../../contracts/CoverMe.sol";
import {MockConfidentialToken} from "../../contracts/mocks/MockConfidentialToken.sol";

/// @notice FHE tests against Zama's cleartext FHEVM stack (@fhevm/forge).
///         Values are cleartext inside the mock stack so tests can assert them,
///         but ACL checks are enforced: decrypt() reverts without an FHE.allow,
///         decryptPublic() reverts without makePubliclyDecryptable.
///         Amounts are cUSDCMock base units (6 decimals): 1_000_000 = 1.0 cUSDC.
contract CoverMeTest is TestFhevm {
    MockConfidentialToken internal token;
    CoverMe internal coverMe;

    address internal organizer;
    uint256 internal organizerKey;
    address internal verifier;
    uint256 internal verifierKey;
    address internal beneficiary;
    address internal donor1;
    uint256 internal donor1Key;
    address internal donor2;
    address internal stranger;
    uint256 internal strangerKey;

    uint64 internal constant GOAL = 1_000_000_000; // 1,000 cUSDC
    uint64 internal deadline;

    function setUp() public override {
        super.setUp();
        (organizer, organizerKey) = makeAddrAndKey("organizer");
        (verifier, verifierKey) = makeAddrAndKey("verifier");
        beneficiary = makeAddr("beneficiary");
        (donor1, donor1Key) = makeAddrAndKey("donor1");
        donor2 = makeAddr("donor2");
        (stranger, strangerKey) = makeAddrAndKey("stranger");

        token = new MockConfidentialToken();
        coverMe = new CoverMe(address(token)); // owner = this test contract
        deadline = uint64(block.timestamp + 30 days);
    }

    // ------------------------------------------------------------- helpers

    function _createCampaign() internal returns (uint256 id) {
        uint16[] memory bps = new uint16[](2);
        bps[0] = 4000; // 40% deposit
        bps[1] = 6000; // 60% discharge
        vm.prank(organizer);
        id = coverMe.createCampaign(beneficiary, verifier, GOAL, deadline, bps, "ipfs://coverme-demo");
    }

    function _createVerified() internal returns (uint256 id) {
        id = _createCampaign();
        vm.prank(verifier);
        coverMe.verifyCampaign(id);
    }

    function _fundAndApprove(address donor, uint64 amount) internal {
        token.mintPlain(donor, amount);
        vm.prank(donor);
        token.setOperator(address(coverMe), uint48(block.timestamp + 7 days));
    }

    function _donate(uint256 id, address donor, uint64 amount) internal {
        (externalEuint64 enc, bytes memory proof) =
            encryptUint64(amount, address(coverMe), donor);
        vm.prank(donor);
        coverMe.donate(id, enc, proof);
    }

    // ------------------------------------------------------------- creation / validation

    function test_createCampaign_storesPublicFields() public {
        uint256 id = _createCampaign();
        (
            address org,
            address ben,
            address ver,
            uint64 goal,
            uint64 dl,
            CoverMe.Status status,
            bool frozen,
            bool verified,
            uint32 donorCount,
            uint16 releasedBps,
            uint256 milestoneCount,
        ) = coverMe.getCampaign(id);
        assertEq(org, organizer);
        assertEq(ben, beneficiary);
        assertEq(ver, verifier);
        assertEq(goal, GOAL);
        assertEq(dl, deadline);
        assertEq(uint8(status), uint8(CoverMe.Status.Active));
        assertFalse(frozen);
        assertFalse(verified);
        assertEq(donorCount, 0);
        assertEq(releasedBps, 0);
        assertEq(milestoneCount, 2);
        assertEq(coverMe.milestoneThreshold(id, 0), 400_000_000);
        assertEq(coverMe.milestoneThreshold(id, 1), GOAL);
    }

    function test_createCampaign_revertsOnBadMilestones() public {
        uint16[] memory bps = new uint16[](2);
        bps[0] = 4000;
        bps[1] = 5000; // sums to 9000
        vm.prank(organizer);
        vm.expectRevert(CoverMe.InvalidMilestones.selector);
        coverMe.createCampaign(beneficiary, verifier, GOAL, deadline, bps, "");
    }

    function test_createCampaign_revertsOnPastDeadlineAndZeroGoal() public {
        uint16[] memory bps = new uint16[](1);
        bps[0] = 10_000;
        vm.prank(organizer);
        vm.expectRevert(CoverMe.InvalidDeadline.selector);
        coverMe.createCampaign(beneficiary, verifier, GOAL, uint64(block.timestamp), bps, "");

        vm.prank(organizer);
        vm.expectRevert(CoverMe.InvalidGoal.selector);
        coverMe.createCampaign(beneficiary, verifier, 0, deadline, bps, "");
    }

    function test_donate_revertsBeforeVerification() public {
        uint256 id = _createCampaign();
        _fundAndApprove(donor1, 10_000_000);
        (externalEuint64 enc, bytes memory proof) =
            encryptUint64(5_000_000, address(coverMe), donor1);
        vm.prank(donor1);
        vm.expectRevert(CoverMe.CampaignNotVerified.selector);
        coverMe.donate(id, enc, proof);
    }

    function test_verifyCampaign_onlyVerifier() public {
        uint256 id = _createCampaign();
        vm.prank(stranger);
        vm.expectRevert(CoverMe.NotVerifier.selector);
        coverMe.verifyCampaign(id);
    }

    // ------------------------------------------------------------- donate / encrypted total

    function test_donate_encryptedTotalAndContribution() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 500_000_000);
        _fundAndApprove(donor2, 500_000_000);

        _donate(id, donor1, 250_000_000); // 250 cUSDC, amount never plaintext on-chain
        _donate(id, donor2, 150_000_000);
        _donate(id, donor1, 50_000_000); // second gift accumulates

        // Selective disclosure: organizer and verifier can user-decrypt the aggregate.
        assertEq(decrypt(coverMe.getEncryptedTotal(id), address(coverMe), organizerKey), 450_000_000);
        assertEq(decrypt(coverMe.getEncryptedTotal(id), address(coverMe), verifierKey), 450_000_000);
        // Donor decrypts only their own contribution (private receipt).
        assertEq(
            decrypt(coverMe.getContribution(id, donor1), address(coverMe), donor1Key),
            300_000_000
        );
        // Escrow really holds the confidential tokens.
        assertEq(plaintextOf(token.confidentialBalanceOf(address(coverMe))), 450_000_000);
        assertEq(plaintextOf(token.confidentialBalanceOf(donor1)), 200_000_000);

        (,,,,,,,, uint32 donorCount,,,) = coverMe.getCampaign(id);
        assertEq(donorCount, 2);
    }

    function test_donate_strangerCannotDecryptTotal() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 500_000_000);
        _donate(id, donor1, 250_000_000);

        // ACL is the gate: only organizer + verifier may decrypt the aggregate.
        // (decrypt() helper makes internal calls, so expectRevert cannot wrap it;
        // assert the ACL directly instead.)
        assertTrue(coverMe.canDecryptTotal(id, organizer));
        assertTrue(coverMe.canDecryptTotal(id, verifier));
        assertFalse(coverMe.canDecryptTotal(id, stranger));
        assertFalse(coverMe.canDecryptTotal(id, donor1)); // donor != total access
        assertTrue(coverMe.canDecryptContribution(id, donor1, donor1));
        assertFalse(coverMe.canDecryptContribution(id, donor1, stranger));
        assertFalse(coverMe.canDecryptContribution(id, donor1, organizer));
    }

    function test_donate_clampsToDonorBalance() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 10_000_000); // only 10 cUSDC
        _donate(id, donor1, 999_000_000); // tries to give 999
        // ERC-7984 clamping: total reflects the 10 actually transferred.
        assertEq(plaintextOf(coverMe.getEncryptedTotal(id)), 10_000_000);
        assertEq(plaintextOf(coverMe.getContribution(id, donor1)), 10_000_000);
    }

    function test_donate_revertsAfterDeadlineAndWhenFrozen() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 500_000_000);

        vm.prank(verifier);
        coverMe.freeze(id);
        (externalEuint64 enc, bytes memory proof) =
            encryptUint64(1_000_000, address(coverMe), donor1);
        vm.prank(donor1);
        vm.expectRevert(CoverMe.CampaignFrozenError.selector);
        coverMe.donate(id, enc, proof);

        vm.prank(verifier);
        coverMe.unfreeze(id);
        vm.warp(deadline + 1);
        (externalEuint64 enc2, bytes memory proof2) =
            encryptUint64(1_000_000, address(coverMe), donor1);
        vm.prank(donor1);
        vm.expectRevert(CoverMe.DeadlinePassed.selector);
        coverMe.donate(id, enc2, proof2);
    }

    function test_donate_withoutOperatorApprovalReverts() public {
        uint256 id = _createVerified();
        token.mintPlain(donor1, 500_000_000); // funded but no setOperator
        (externalEuint64 enc, bytes memory proof) =
            encryptUint64(1_000_000, address(coverMe), donor1);
        vm.prank(donor1);
        vm.expectRevert(MockConfidentialToken.NotOperator.selector);
        coverMe.donate(id, enc, proof);
    }

    // ------------------------------------------------------------- threshold + milestone release

    function test_milestoneThreshold_publicBoolOnly() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 1_000_000_000);
        _donate(id, donor1, 300_000_000); // below 40% of goal (400)

        vm.prank(organizer);
        coverMe.requestMilestoneCheck(id, 0);
        (, , bool checked, ) = _milestone(id, 0);
        assertTrue(checked);
        // Anyone can publicly decrypt the boolean; the total stays hidden.
        assertFalse(decryptPublic(_thresholdMet(id, 0)));

        _donate(id, donor1, 150_000_000); // total 450 >= 400
        vm.prank(verifier);
        coverMe.requestMilestoneCheck(id, 0);
        assertTrue(decryptPublic(_thresholdMet(id, 0)));

        vm.prank(organizer);
        coverMe.requestGoalCheck(id);
        (bool goalChecked, ) = coverMe.getGoalMet(id);
        assertTrue(goalChecked);
        assertFalse(decryptPublic(_goalMet(id))); // 450 < 1000 goal
    }

    function test_releaseMilestone_paysBeneficiaryEncrypted() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 1_200_000_000);
        _donate(id, donor1, 1_100_000_000); // over goal: 1,100

        // Release requires a prior threshold check (public audit snapshot).
        vm.prank(verifier);
        vm.expectRevert(CoverMe.ThresholdNotChecked.selector);
        coverMe.approveAndReleaseMilestone(id, 0, keccak256("deposit-proof"));

        vm.prank(organizer);
        coverMe.requestMilestoneCheck(id, 0);
        assertTrue(decryptPublic(_thresholdMet(id, 0)));

        // Only the verifier releases, sequentially.
        vm.prank(organizer);
        vm.expectRevert(CoverMe.NotVerifier.selector);
        coverMe.approveAndReleaseMilestone(id, 0, keccak256("deposit-proof"));

        vm.prank(verifier);
        coverMe.approveAndReleaseMilestone(id, 0, keccak256("deposit-proof"));
        assertEq(plaintextOf(token.confidentialBalanceOf(beneficiary)), 400_000_000);
        assertEq(plaintextOf(coverMe.getEncryptedReleasedTotal(id)), 400_000_000);

        // Double release reverts.
        vm.prank(verifier);
        vm.expectRevert(CoverMe.MilestoneAlreadyReleased.selector);
        coverMe.approveAndReleaseMilestone(id, 0, keccak256("again"));

        vm.prank(organizer);
        coverMe.requestMilestoneCheck(id, 1);
        vm.prank(verifier);
        coverMe.approveAndReleaseMilestone(id, 1, keccak256("discharge-proof"));
        assertEq(plaintextOf(token.confidentialBalanceOf(beneficiary)), 1_000_000_000);

        (,,,,, CoverMe.Status status,,,,,,) = coverMe.getCampaign(id);
        assertEq(uint8(status), uint8(CoverMe.Status.Completed));

        // Surplus above goal (100) goes to beneficiary, computed under FHE.
        vm.prank(verifier);
        coverMe.releaseSurplus(id);
        assertEq(plaintextOf(token.confidentialBalanceOf(beneficiary)), 1_100_000_000);
        assertEq(plaintextOf(token.confidentialBalanceOf(address(coverMe))), 0);
    }

    function test_releaseMilestone_outOfOrderReverts() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 1_000_000_000);
        _donate(id, donor1, 1_000_000_000);
        vm.prank(organizer);
        coverMe.requestMilestoneCheck(id, 1);
        vm.prank(verifier);
        vm.expectRevert(CoverMe.PreviousMilestoneNotReleased.selector);
        coverMe.approveAndReleaseMilestone(id, 1, keccak256("proof"));
    }

    // ------------------------------------------------------------- failure + refund

    function test_refund_fullWhenGoalMissed() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 500_000_000);
        _fundAndApprove(donor2, 500_000_000);
        _donate(id, donor1, 200_000_000);
        _donate(id, donor2, 100_000_000); // 300 of 1000 goal

        // Cannot fail before deadline.
        vm.prank(verifier);
        vm.expectRevert(CoverMe.DeadlineNotPassed.selector);
        coverMe.markFailed(id);

        vm.warp(deadline + 1);
        vm.prank(organizer);
        coverMe.requestGoalCheck(id);
        assertFalse(decryptPublic(_goalMet(id)));

        vm.prank(verifier);
        coverMe.markFailed(id);

        vm.prank(donor1);
        coverMe.claimRefund(id);
        assertEq(plaintextOf(token.confidentialBalanceOf(donor1)), 500_000_000); // made whole
        assertEq(plaintextOf(coverMe.getEncryptedRefundedTotal(id)), 200_000_000);

        // One claim only.
        vm.prank(donor1);
        vm.expectRevert(CoverMe.AlreadyRefunded.selector);
        coverMe.claimRefund(id);

        // Non-donor has nothing to claim.
        vm.prank(stranger);
        vm.expectRevert(CoverMe.NoContribution.selector);
        coverMe.claimRefund(id);

        vm.prank(donor2);
        coverMe.claimRefund(id);
        assertEq(plaintextOf(token.confidentialBalanceOf(address(coverMe))), 0);
    }

    function test_refund_partialAfterMilestoneReleased() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 1_000_000_000);
        _donate(id, donor1, 500_000_000); // reaches 40% milestone, not full goal

        vm.prank(organizer);
        coverMe.requestMilestoneCheck(id, 0);
        vm.prank(verifier);
        coverMe.approveAndReleaseMilestone(id, 0, keccak256("deposit-proof"));
        assertEq(plaintextOf(token.confidentialBalanceOf(beneficiary)), 400_000_000);

        vm.warp(deadline + 1);
        vm.prank(verifier);
        coverMe.markFailed(id);

        // Refund = contribution * (10000-4000)/10000 = 500 * 60% = 300.
        // Escrow holds 100 after the 400 payout, so ERC-7984 clamping pays 100.
        // (Documented behaviour: partial-release refunds are capped by what remains.)
        vm.prank(donor1);
        coverMe.claimRefund(id);
        assertEq(plaintextOf(token.confidentialBalanceOf(donor1)), 600_000_000);
        assertEq(plaintextOf(token.confidentialBalanceOf(address(coverMe))), 0);
    }

    function test_markFailed_ownerAfterGraceOnly() public {
        uint256 id = _createVerified();
        vm.warp(deadline + 1);
        // Owner (this contract) cannot fail it immediately after deadline...
        vm.expectRevert(CoverMe.NotVerifierOrOwner.selector);
        coverMe.markFailed(id);
        // ...but can after the grace period if the verifier vanished.
        vm.warp(deadline + coverMe.FAILED_GRACE() + 1);
        coverMe.markFailed(id);
        (,,,,, CoverMe.Status status,,,,,,) = coverMe.getCampaign(id);
        assertEq(uint8(status), uint8(CoverMe.Status.Failed));
    }

    function test_freeze_blocksReleaseAndRefund() public {
        uint256 id = _createVerified();
        _fundAndApprove(donor1, 1_000_000_000);
        _donate(id, donor1, 500_000_000);
        vm.prank(organizer);
        coverMe.requestMilestoneCheck(id, 0);

        vm.prank(verifier);
        coverMe.freeze(id);
        vm.prank(verifier);
        vm.expectRevert(CoverMe.CampaignFrozenError.selector);
        coverMe.approveAndReleaseMilestone(id, 0, keccak256("proof"));

        vm.prank(stranger);
        vm.expectRevert(CoverMe.NotVerifierOrOwner.selector);
        coverMe.unfreeze(id);
    }

    function test_cancel_onlyBeforeDonations() public {
        uint256 id = _createVerified();
        vm.prank(organizer);
        coverMe.cancelCampaign(id);
        (,,,,, CoverMe.Status status,,,,,,) = coverMe.getCampaign(id);
        assertEq(uint8(status), uint8(CoverMe.Status.Cancelled));

        uint256 id2 = _createVerified();
        _fundAndApprove(donor1, 10_000_000);
        _donate(id2, donor1, 10_000_000);
        vm.prank(organizer);
        vm.expectRevert(CoverMe.HasDonations.selector);
        coverMe.cancelCampaign(id2);
    }

    // ------------------------------------------------------------- tuple helpers

    function _milestone(uint256 id, uint256 idx)
        internal
        view
        returns (uint16, bool, bool, bytes32)
    {
        (uint16 bps, bool released, bool checked, , bytes32 evidence) =
            coverMe.getMilestone(id, idx);
        return (bps, released, checked, evidence);
    }

    function _thresholdMet(uint256 id, uint256 idx) internal view returns (ebool handle) {
        (, , , handle, ) = coverMe.getMilestone(id, idx);
    }

    function _goalMet(uint256 id) internal view returns (ebool handle) {
        (, handle) = coverMe.getGoalMet(id);
    }
}
