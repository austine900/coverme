// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984Minimal} from "./interfaces/IERC7984Minimal.sol";

/// @title CoverMe — private crowdfunding escrow (BNB testnet, Zama FHEVM, supporting layer)
/// @notice "Private giving. Public proof." Campaigns are live immediately:
///         no approval, no verifier gate. Milestones are a public spending
///         plan (display + threshold booleans only), never a payout gate.
///         At deadline the beneficiary is paid whatever was raised, goal
///         met or not — donors are never refunded.
/// @dev Amounts/total/contributions/payout are euint64 handles; custody is
///      real ERC-7984 cUSDCMock via confidentialTransferFrom/Transfer
///      (testnet mock money). Goal + milestone bps public, so plan shares
///      derivable; raised total hidden except organizer ACL. Threshold
///      ebools publicly decryptable. Addresses/timing/donor count public.
contract CoverMe is ZamaBscConfig {
    // ------------------------------------------------------------------ types

    enum Status {
        Active, // live immediately on creation
        PaidOut, // deadline payout to beneficiary (whatever was raised)
        Cancelled // organizer cancelled before any donation
    }

    struct Milestone {
        uint16 bps; // spending-plan share (display only), sum 10_000
        bool thresholdChecked;
        ebool thresholdMet; // publicly decryptable snapshot from last check
    }

    struct Campaign {
        address organizer;
        address beneficiary; // person or institution paid directly
        uint64 goal; // public, in token base units (cUSDCMock: 6 decimals)
        uint64 deadline; // unix seconds
        Status status;
        uint32 donorCount;
        euint64 total; // encrypted sum of actual transferred donations
        euint64 paidTotal; // encrypted beneficiary payout
        ebool goalMet; // publicly decryptable snapshot from last goal check
        bool goalChecked;
        string metadataURI; // off-chain story/evidence pointer (no private docs on-chain)
        Milestone[] milestones;
        mapping(address => euint64) contributions;
        mapping(address => bool) hasDonated;
    }

    // ------------------------------------------------------------------ state

    /// @notice ERC-7984 confidential token held in escrow (BSC testnet cUSDCMock).
    IERC7984Minimal public immutable token;

    address public immutable owner;

    uint256 public nextCampaignId;
    mapping(uint256 => Campaign) private _campaigns;

    uint256 private _lock = 1;

    uint16 public constant BPS_TOTAL = 10_000;
    uint256 public constant MAX_MILESTONES = 10;

    // ------------------------------------------------------------------ events
    // No event ever carries a plaintext amount.

    event CampaignCreated(uint256 indexed campaignId, address indexed organizer, address indexed beneficiary, uint64 goal, uint64 deadline, string metadataURI);
    event DonationReceived(uint256 indexed campaignId, address indexed donor, uint32 donorCount);
    event MilestoneCheckRequested(
        uint256 indexed campaignId,
        uint256 indexed milestoneIndex,
        uint64 threshold,
        ebool thresholdMet
    );
    event GoalCheckRequested(uint256 indexed campaignId, ebool goalMet);
    event CampaignCancelled(uint256 indexed campaignId);
    event BeneficiaryPaid(uint256 indexed campaignId, address indexed beneficiary);

    // ------------------------------------------------------------------ errors

    error ZeroAddress();
    error InvalidGoal();
    error InvalidDeadline();
    error InvalidMilestones();
    error CampaignNotFound();
    error NotOrganizer();
    error CampaignNotActive();
    error DeadlinePassed();
    error DeadlineNotPassed();
    error MilestoneNotFound();
    error HasDonations();
    error Reentrant();

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrant();
        _lock = 2;
        _;
        _lock = 1;
    }

    constructor(address token_) {
        if (token_ == address(0)) revert ZeroAddress();
        token = IERC7984Minimal(token_);
        owner = msg.sender;
    }

    // ------------------------------------------------------------- create/verify

    /// @notice Create a campaign. Live immediately; no approval gate.
    /// @param milestoneBps Milestone shares of the goal; must sum to 10_000.
    function createCampaign(
        address beneficiary,
        uint64 goal,
        uint64 deadline,
        uint16[] calldata milestoneBps,
        string calldata metadataURI
    ) external returns (uint256 campaignId) {
        if (beneficiary == address(0)) revert ZeroAddress();
        if (goal == 0) revert InvalidGoal();
        if (deadline <= block.timestamp) revert InvalidDeadline();
        if (milestoneBps.length == 0 || milestoneBps.length > MAX_MILESTONES) {
            revert InvalidMilestones();
        }
        uint256 sum;
        for (uint256 i = 0; i < milestoneBps.length; i++) {
            if (milestoneBps[i] == 0) revert InvalidMilestones();
            sum += milestoneBps[i];
        }
        if (sum != BPS_TOTAL) revert InvalidMilestones();

        campaignId = nextCampaignId++;
        Campaign storage c = _campaigns[campaignId];
        c.organizer = msg.sender;
        c.beneficiary = beneficiary;
        c.goal = goal;
        c.deadline = deadline;
        c.status = Status.Active;
        c.metadataURI = metadataURI;
        for (uint256 i = 0; i < milestoneBps.length; i++) {
            c.milestones.push(
                Milestone({bps: milestoneBps[i], thresholdChecked: false, thresholdMet: ebool.wrap(bytes32(0))})
            );
        }

        emit CampaignCreated(campaignId, msg.sender, beneficiary, goal, deadline, metadataURI);
    }

    /// @notice Organizer cancels before any donation has arrived.
    function cancelCampaign(uint256 campaignId) external {
        Campaign storage c = _get(campaignId);
        if (msg.sender != c.organizer) revert NotOrganizer();
        if (c.status != Status.Active) revert CampaignNotActive();
        if (c.donorCount != 0) revert HasDonations();
        c.status = Status.Cancelled;
        emit CampaignCancelled(campaignId);
    }

    // ------------------------------------------------------------------ donate

    /// @notice Donate an encrypted amount. The donor must first call
    ///         `token.setOperator(address(this), until)` so escrow can pull funds.
    /// @dev The encrypted input is bound to (this contract, msg.sender) by the
    ///      relayer SDK; FHE.fromExternal verifies the ZK input proof. The amount
    ///      actually transferred (clamped to the donor's encrypted balance by the
    ///      token) is what gets added to the total and the donor's contribution.
    function donate(
        uint256 campaignId,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) external nonReentrant {
        Campaign storage c = _get(campaignId);
        if (c.status != Status.Active) revert CampaignNotActive();
        if (block.timestamp > c.deadline) revert DeadlinePassed();

        euint64 amount = FHE.fromExternal(encryptedAmount, inputProof);
        FHE.allowThis(amount);
        FHE.allowTransient(amount, address(token));
        euint64 transferred = token.confidentialTransferFrom(msg.sender, address(this), amount);

        c.total = _add(c.total, transferred);
        _allowAggregate(c, c.total);

        euint64 contribution = _addOrReuse(c.contributions[msg.sender], transferred);
        c.contributions[msg.sender] = contribution;
        FHE.allowThis(contribution);
        FHE.allow(contribution, msg.sender); // donor can decrypt own receipt total

        if (!c.hasDonated[msg.sender]) {
            c.hasDonated[msg.sender] = true;
            c.donorCount += 1;
        }
        emit DonationReceived(campaignId, msg.sender, c.donorCount);
    }

    // ------------------------------------------------------- threshold / goal checks

    /// @notice Compute (under FHE) whether the encrypted total has reached the
    ///         cumulative threshold for milestone `milestoneIndex`, and make that
    ///         single boolean publicly decryptable. The total itself stays hidden.
    /// @dev Snapshot semantics: the ebool reflects the total at request time.
    ///      Re-request after more donations to refresh it.
    function requestMilestoneCheck(uint256 campaignId, uint256 milestoneIndex) external {
        Campaign storage c = _get(campaignId);
        if (milestoneIndex >= c.milestones.length) revert MilestoneNotFound();

        uint64 threshold = _cumulativeThreshold(c, milestoneIndex);
        ebool met = FHE.ge(_totalOrZero(c), threshold);
        FHE.allowThis(met);
        FHE.allow(met, c.organizer);
        FHE.makePubliclyDecryptable(met);

        Milestone storage m = c.milestones[milestoneIndex];
        m.thresholdMet = met;
        m.thresholdChecked = true;
        emit MilestoneCheckRequested(campaignId, milestoneIndex, threshold, met);
    }

    /// @notice Compute (under FHE) whether the encrypted total reached the goal;
    ///         the boolean is publicly decryptable, the total is not.
    function requestGoalCheck(uint256 campaignId) external {
        Campaign storage c = _get(campaignId);

        ebool met = FHE.ge(_totalOrZero(c), c.goal);
        FHE.allowThis(met);
        FHE.allow(met, c.organizer);
        FHE.makePubliclyDecryptable(met);

        c.goalMet = met;
        c.goalChecked = true;
        emit GoalCheckRequested(campaignId, met);
    }

    // ------------------------------------------------------------------ payout

    /// @notice Deadline payout: beneficiary receives whatever was raised,
    ///         goal met or not. Anyone may trigger; funds only go to
    ///         beneficiary. No refund, no approval, milestones display only.
    function claimPayout(uint256 campaignId) external nonReentrant {
        Campaign storage c = _get(campaignId);
        if (c.status != Status.Active) revert CampaignNotActive();
        if (block.timestamp <= c.deadline) revert DeadlineNotPassed();
        c.status = Status.PaidOut;
        euint64 amount = _subClamped(_totalOrZero(c), _orZero(c.paidTotal));
        FHE.allowThis(amount);
        FHE.allowTransient(amount, address(token));
        euint64 transferred = token.confidentialTransfer(c.beneficiary, amount);
        c.paidTotal = _add(c.paidTotal, transferred);
        _allowAggregate(c, c.paidTotal);
        FHE.allow(transferred, c.beneficiary);
        emit BeneficiaryPaid(campaignId, c.beneficiary);
    }

    // ------------------------------------------------------------------ views

    /// @notice Public campaign fields. Contains no amounts raised — see
    ///         {getEncryptedTotal} for the ACL-gated encrypted aggregate.
    function getCampaign(
        uint256 campaignId
    )
        external
        view
        returns (
            address organizer,
            address beneficiary,
            uint64 goal,
            uint64 deadline,
            Status status,
            uint32 donorCount,
            uint256 milestoneCount,
            string memory metadataURI
        )
    {
        Campaign storage c = _get(campaignId);
        return (
            c.organizer,
            c.beneficiary,
            c.goal,
            c.deadline,
            c.status,
            c.donorCount,
            c.milestones.length,
            c.metadataURI
        );
    }

    function getMilestone(
        uint256 campaignId,
        uint256 milestoneIndex
    )
        external
        view
        returns (uint16 bps, bool thresholdChecked, ebool thresholdMet)
    {
        Campaign storage c = _get(campaignId);
        if (milestoneIndex >= c.milestones.length) revert MilestoneNotFound();
        Milestone storage m = c.milestones[milestoneIndex];
        return (m.bps, m.thresholdChecked, m.thresholdMet);
    }

    /// @notice Encrypted total handle. Only organizer holds ACL access.
    function getEncryptedTotal(uint256 campaignId) external view returns (euint64) {
        return _get(campaignId).total;
    }

    function getEncryptedPaidTotal(uint256 campaignId) external view returns (euint64) {
        return _get(campaignId).paidTotal;
    }

    /// @notice Encrypted contribution handle; only that donor holds ACL access.
    function getContribution(uint256 campaignId, address donor) external view returns (euint64) {
        return _get(campaignId).contributions[donor];
    }

    /// @notice Whether `account` can decrypt total (organizer only).
    function canDecryptTotal(uint256 campaignId, address account) external view returns (bool) {
        euint64 total = _get(campaignId).total;
        return FHE.isInitialized(total) && FHE.isAllowed(total, account);
    }

    /// @notice Whether `account` can decrypt `donor`'s contribution (only the donor).
    function canDecryptContribution(
        uint256 campaignId,
        address donor,
        address account
    ) external view returns (bool) {
        euint64 contribution = _get(campaignId).contributions[donor];
        return FHE.isInitialized(contribution) && FHE.isAllowed(contribution, account);
    }

    function hasDonated(uint256 campaignId, address donor) external view returns (bool) {
        return _get(campaignId).hasDonated[donor];
    }


    /// @notice Publicly decryptable goal-reached snapshot (valid only if goalChecked).
    function getGoalMet(uint256 campaignId) external view returns (bool checked, ebool goalMet) {
        Campaign storage c = _get(campaignId);
        return (c.goalChecked, c.goalMet);
    }

    /// @notice Cumulative plaintext threshold for a milestone (from public goal + bps).
    function milestoneThreshold(
        uint256 campaignId,
        uint256 milestoneIndex
    ) external view returns (uint64) {
        Campaign storage c = _get(campaignId);
        if (milestoneIndex >= c.milestones.length) revert MilestoneNotFound();
        return _cumulativeThreshold(c, milestoneIndex);
    }

    // ------------------------------------------------------------------ internals

    function _get(uint256 campaignId) internal view returns (Campaign storage c) {
        if (campaignId >= nextCampaignId) revert CampaignNotFound();
        c = _campaigns[campaignId];
    }

    /// @dev FHE add that treats an uninitialised handle as zero. Always returns a
    ///      fresh handle: reusing `b` directly would inherit b's ACL grants (e.g.
    ///      the token grants the donor access to the transferred handle, which
    ///      must not become access to the campaign total).
    function _add(euint64 a, euint64 b) internal returns (euint64) {
        if (!FHE.isInitialized(a)) return FHE.add(b, FHE.asEuint64(0));
        if (!FHE.isInitialized(b)) return FHE.add(a, FHE.asEuint64(0));
        return FHE.add(a, b);
    }

    /// @dev Like {_add} but reuses `b` for the first contribution: the donor is
    ///      already ACL-granted that handle by the token, and reusing it keeps the
    ///      contribution handle distinct from the total handle (FHE handles are
    ///      deterministic, so add(transferred, 0) twice would collide and the
    ///      donor's contribution grant would silently become total access).
    function _addOrReuse(euint64 a, euint64 b) internal returns (euint64) {
        if (!FHE.isInitialized(a)) return b;
        if (!FHE.isInitialized(b)) return a;
        return FHE.add(a, b);
    }

    function _orZero(euint64 a) internal returns (euint64) {
        return FHE.isInitialized(a) ? a : FHE.asEuint64(0);
    }

    function _totalOrZero(Campaign storage c) internal returns (euint64) {
        euint64 total = _orZero(c.total);
        FHE.allowThis(total);
        return total;
    }

    /// @dev max(a - b, 0) under FHE, without revealing either value.
    function _subClamped(euint64 a, euint64 b) internal returns (euint64) {
        return FHE.select(FHE.ge(a, b), FHE.sub(a, b), FHE.asEuint64(0));
    }

    /// @dev Selective disclosure: contract + organizer only.
    function _allowAggregate(Campaign storage c, euint64 value) internal {
        FHE.allowThis(value);
        FHE.allow(value, c.organizer);
    }

    function _cumulativeThreshold(
        Campaign storage c,
        uint256 milestoneIndex
    ) internal view returns (uint64) {
        uint256 cumBps;
        for (uint256 i = 0; i <= milestoneIndex; i++) {
            cumBps += c.milestones[i].bps;
        }
        return uint64((uint256(c.goal) * cumBps) / BPS_TOTAL);
    }
}
