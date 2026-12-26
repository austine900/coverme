// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984Minimal} from "./interfaces/IERC7984Minimal.sol";

/// @title CoverMe — private crowdfunding escrow (BNB Chain testnet, Zama FHEVM)
/// @notice "Private giving. Public proof."
/// @dev How privacy works here, honestly:
///      - Donation amounts, the campaign total, per-donor contributions, released
///        and refunded totals are euint64 ciphertext handles. The contract only
///        ever adds/compares them under FHE; no plaintext amount is stored or emitted.
///      - Custody is real: donations move ERC-7984 cUSDCMock into this contract via
///        `confidentialTransferFrom` (donor first calls `setOperator(CoverMe, until)`
///        on the token), milestone tranches move out via `confidentialTransfer`
///        to the beneficiary, and refunds move back to donors. This is NOT
///        accounting-only — but it is testnet mock money, not real funds.
///      - The goal and milestone percentages (bps) are public by design, so a
///        milestone tranche size (goal * bps / 10_000) is derivable by anyone.
///        What stays hidden is how much was actually raised and who gave what.
///      - Selective disclosure: the encrypted total is ACL-granted to the organizer
///        and verifier only (they user-decrypt it off-chain via the Zama relayer).
///        Each donor is granted their own contribution handle. Nobody else can decrypt.
///      - Threshold checks (`FHE.ge(total, threshold)`) produce an ebool that is made
///        publicly decryptable: anyone can verify "milestone threshold met: true/false"
///        without learning the total. The contract itself cannot branch on an ebool,
///        so release/failure remain verifier-gated actions; the public ebool snapshot
///        makes a dishonest release/failure publicly auditable after the fact.
///        (A future version can gate release on a KMS public-decryption proof via
///        FHE.checkSignatures instead of verifier trust.)
///      - Public on-chain, unavoidably: wallet addresses, timing, donor count,
///        campaign metadata, milestone bps, and the fact that a donation happened.
contract CoverMe is ZamaBscConfig {
    // ------------------------------------------------------------------ types

    enum Status {
        Active,
        Failed, // deadline passed, goal missed -> refunds open
        Completed, // all milestones released
        Cancelled // organizer cancelled before any donation
    }

    struct Milestone {
        uint16 bps; // share of goal, basis points; all milestones sum to 10_000
        bool released;
        bool thresholdChecked;
        ebool thresholdMet; // publicly decryptable snapshot from last check
        bytes32 evidenceHash; // hash of proof-of-spend evidence, set at release
    }

    struct Campaign {
        address organizer;
        address beneficiary; // person or institution paid directly
        address verifier;
        uint64 goal; // public, in token base units (cUSDCMock: 6 decimals)
        uint64 deadline; // unix seconds
        Status status;
        bool frozen;
        bool verified; // verifier approved the campaign; donations require this
        uint32 donorCount; // unique donor addresses (a zero-value donate still counts)
        uint16 releasedBps; // cumulative bps released so far
        euint64 total; // encrypted sum of actual transferred donations
        euint64 releasedTotal; // encrypted sum of actual milestone/surplus payouts
        euint64 refundedTotal; // encrypted sum of actual refunds
        ebool goalMet; // publicly decryptable snapshot from last goal check
        bool goalChecked;
        string metadataURI; // off-chain story/evidence pointer (no private docs on-chain)
        Milestone[] milestones;
        mapping(address => euint64) contributions;
        mapping(address => bool) hasDonated;
        mapping(address => bool) refundClaimed;
    }

    // ------------------------------------------------------------------ state

    /// @notice ERC-7984 confidential token held in escrow (BSC testnet cUSDCMock).
    IERC7984Minimal public immutable token;

    /// @notice Deployer/admin: can freeze/unfreeze any campaign and mark a campaign
    ///         failed after deadline + grace if the verifier disappears.
    address public immutable owner;

    uint256 public nextCampaignId;
    mapping(uint256 => Campaign) private _campaigns;

    uint256 private _lock = 1;

    uint16 public constant BPS_TOTAL = 10_000;
    uint256 public constant MAX_MILESTONES = 10;
    uint64 public constant FAILED_GRACE = 7 days;

    // ------------------------------------------------------------------ events
    // No event ever carries a plaintext amount.

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed organizer,
        address indexed beneficiary,
        address verifier,
        uint64 goal,
        uint64 deadline,
        string metadataURI
    );
    event CampaignVerified(uint256 indexed campaignId, address indexed verifier);
    event DonationReceived(uint256 indexed campaignId, address indexed donor, uint32 donorCount);
    event MilestoneCheckRequested(
        uint256 indexed campaignId,
        uint256 indexed milestoneIndex,
        uint64 threshold,
        ebool thresholdMet
    );
    event GoalCheckRequested(uint256 indexed campaignId, ebool goalMet);
    event MilestoneReleased(
        uint256 indexed campaignId,
        uint256 indexed milestoneIndex,
        uint16 bps,
        bytes32 evidenceHash
    );
    event SurplusReleased(uint256 indexed campaignId, address indexed beneficiary);
    event CampaignFailed(uint256 indexed campaignId);
    event CampaignCompleted(uint256 indexed campaignId);
    event CampaignCancelled(uint256 indexed campaignId);
    event RefundClaimed(uint256 indexed campaignId, address indexed donor);
    event CampaignFrozen(uint256 indexed campaignId, address indexed by);
    event CampaignUnfrozen(uint256 indexed campaignId, address indexed by);

    // ------------------------------------------------------------------ errors

    error ZeroAddress();
    error InvalidGoal();
    error InvalidDeadline();
    error InvalidMilestones();
    error CampaignNotFound();
    error NotOrganizer();
    error NotVerifier();
    error NotVerifierOrOwner();
    error CampaignNotActive();
    error CampaignNotVerified();
    error CampaignFrozenError();
    error DeadlinePassed();
    error DeadlineNotPassed();
    error MilestoneNotFound();
    error MilestoneAlreadyReleased();
    error PreviousMilestoneNotReleased();
    error ThresholdNotChecked();
    error NotFailed();
    error AlreadyRefunded();
    error NoContribution();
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

    /// @notice Create a campaign. Organizer is the caller; donations open only
    ///         after the verifier approves via {verifyCampaign}.
    /// @param milestoneBps Milestone shares of the goal; must sum to 10_000.
    function createCampaign(
        address beneficiary,
        address verifier,
        uint64 goal,
        uint64 deadline,
        uint16[] calldata milestoneBps,
        string calldata metadataURI
    ) external returns (uint256 campaignId) {
        if (beneficiary == address(0) || verifier == address(0)) revert ZeroAddress();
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
        c.verifier = verifier;
        c.goal = goal;
        c.deadline = deadline;
        c.status = Status.Active;
        c.metadataURI = metadataURI;
        for (uint256 i = 0; i < milestoneBps.length; i++) {
            c.milestones.push(
                Milestone({
                    bps: milestoneBps[i],
                    released: false,
                    thresholdChecked: false,
                    thresholdMet: ebool.wrap(bytes32(0)),
                    evidenceHash: bytes32(0)
                })
            );
        }

        emit CampaignCreated(
            campaignId, msg.sender, beneficiary, verifier, goal, deadline, metadataURI
        );
    }

    /// @notice Verifier approves the campaign (evidence reviewed off-chain).
    function verifyCampaign(uint256 campaignId) external {
        Campaign storage c = _get(campaignId);
        if (msg.sender != c.verifier) revert NotVerifier();
        if (c.status != Status.Active) revert CampaignNotActive();
        c.verified = true;
        emit CampaignVerified(campaignId, msg.sender);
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
        if (!c.verified) revert CampaignNotVerified();
        if (c.frozen) revert CampaignFrozenError();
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
        if (msg.sender != c.organizer && msg.sender != c.verifier) revert NotVerifierOrOwner();
        if (milestoneIndex >= c.milestones.length) revert MilestoneNotFound();

        uint64 threshold = _cumulativeThreshold(c, milestoneIndex);
        ebool met = FHE.ge(_totalOrZero(c), threshold);
        FHE.allowThis(met);
        FHE.allow(met, c.organizer);
        FHE.allow(met, c.verifier);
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
        if (msg.sender != c.organizer && msg.sender != c.verifier) revert NotVerifierOrOwner();

        ebool met = FHE.ge(_totalOrZero(c), c.goal);
        FHE.allowThis(met);
        FHE.allow(met, c.organizer);
        FHE.allow(met, c.verifier);
        FHE.makePubliclyDecryptable(met);

        c.goalMet = met;
        c.goalChecked = true;
        emit GoalCheckRequested(campaignId, met);
    }

    // ------------------------------------------------------------- milestone release

    /// @notice Verifier approves milestone evidence and releases that tranche
    ///         directly to the beneficiary as an encrypted ERC-7984 transfer.
    /// @dev Sequential: milestone i releases only after i-1. A threshold check must
    ///      have been requested first, so the public ebool snapshot exists for audit;
    ///      the verifier is expected to decrypt it (and the total, via selective ACL)
    ///      and review evidence off-chain before calling. The tranche is
    ///      goal * bps / 10_000 (derivable from public goal+bps); if escrow holds
    ///      less, the token clamps the transfer to the available encrypted balance.
    function approveAndReleaseMilestone(
        uint256 campaignId,
        uint256 milestoneIndex,
        bytes32 evidenceHash
    ) external nonReentrant {
        Campaign storage c = _get(campaignId);
        if (msg.sender != c.verifier) revert NotVerifier();
        if (c.status != Status.Active) revert CampaignNotActive();
        if (c.frozen) revert CampaignFrozenError();
        if (milestoneIndex >= c.milestones.length) revert MilestoneNotFound();

        Milestone storage m = c.milestones[milestoneIndex];
        if (m.released) revert MilestoneAlreadyReleased();
        if (milestoneIndex > 0 && !c.milestones[milestoneIndex - 1].released) {
            revert PreviousMilestoneNotReleased();
        }
        if (!m.thresholdChecked) revert ThresholdNotChecked();

        m.released = true;
        m.evidenceHash = evidenceHash;
        c.releasedBps += m.bps;

        uint64 tranche = uint64((uint256(c.goal) * m.bps) / BPS_TOTAL);
        euint64 amount = FHE.asEuint64(tranche);
        FHE.allowThis(amount);
        FHE.allowTransient(amount, address(token));
        euint64 transferred = token.confidentialTransfer(c.beneficiary, amount);

        c.releasedTotal = _add(c.releasedTotal, transferred);
        _allowAggregate(c, c.releasedTotal);
        FHE.allow(transferred, c.beneficiary);

        emit MilestoneReleased(campaignId, milestoneIndex, m.bps, evidenceHash);

        if (c.releasedBps == BPS_TOTAL) {
            c.status = Status.Completed;
            emit CampaignCompleted(campaignId);
        }
    }

    /// @notice After all milestones released, send any surplus above the goal
    ///         (encrypted total - encrypted released) to the beneficiary.
    /// @dev Computed entirely under FHE with clamping at zero; the surplus amount
    ///      is never revealed. Verifier-gated like milestone releases.
    function releaseSurplus(uint256 campaignId) external nonReentrant {
        Campaign storage c = _get(campaignId);
        if (msg.sender != c.verifier) revert NotVerifier();
        if (c.status != Status.Completed) revert CampaignNotActive();
        if (c.frozen) revert CampaignFrozenError();

        euint64 surplus = _subClamped(_totalOrZero(c), _orZero(c.releasedTotal));
        FHE.allowThis(surplus);
        FHE.allowTransient(surplus, address(token));
        euint64 transferred = token.confidentialTransfer(c.beneficiary, surplus);

        c.releasedTotal = _add(c.releasedTotal, transferred);
        _allowAggregate(c, c.releasedTotal);
        FHE.allow(transferred, c.beneficiary);
        emit SurplusReleased(campaignId, c.beneficiary);
    }

    // ------------------------------------------------------------------ failure / refund

    /// @notice Mark a campaign failed after its deadline (goal missed), opening refunds.
    /// @dev Verifier may call right after the deadline — expected to first decrypt the
    ///      publicly-decryptable goalMet ebool / selective total. Owner may call after
    ///      deadline + FAILED_GRACE so funds cannot be stuck by a vanished verifier.
    ///      A campaign whose milestones are all released is Completed and cannot fail.
    function markFailed(uint256 campaignId) external {
        Campaign storage c = _get(campaignId);
        if (c.status != Status.Active) revert CampaignNotActive();
        if (block.timestamp <= c.deadline) revert DeadlineNotPassed();
        bool isVerifier = msg.sender == c.verifier;
        bool isOwnerAfterGrace =
            msg.sender == owner && block.timestamp > c.deadline + FAILED_GRACE;
        if (!isVerifier && !isOwnerAfterGrace) revert NotVerifierOrOwner();

        c.status = Status.Failed;
        emit CampaignFailed(campaignId);
    }

    /// @notice Claim an encrypted refund after the campaign failed.
    /// @dev Refund = contribution * (10_000 - releasedBps) / 10_000, computed under
    ///      FHE: full refund if nothing was released; if some milestones were paid
    ///      (e.g. a hospital deposit) donors get back the unreleased share of their
    ///      own contribution. Integer division dust stays in escrow. One claim per donor.
    function claimRefund(uint256 campaignId) external nonReentrant {
        Campaign storage c = _get(campaignId);
        if (c.status != Status.Failed) revert NotFailed();
        if (c.frozen) revert CampaignFrozenError();
        if (c.refundClaimed[msg.sender]) revert AlreadyRefunded();
        euint64 contribution = c.contributions[msg.sender];
        if (!FHE.isInitialized(contribution)) revert NoContribution();

        c.refundClaimed[msg.sender] = true;

        uint64 unreleasedBps = uint64(BPS_TOTAL - c.releasedBps);
        euint64 refundable = FHE.div(FHE.mul(contribution, unreleasedBps), uint64(BPS_TOTAL));
        FHE.allowThis(refundable);
        FHE.allowTransient(refundable, address(token));
        euint64 transferred = token.confidentialTransfer(msg.sender, refundable);

        c.refundedTotal = _add(c.refundedTotal, transferred);
        _allowAggregate(c, c.refundedTotal);
        FHE.allow(transferred, msg.sender);
        emit RefundClaimed(campaignId, msg.sender);
    }

    // ------------------------------------------------------------------ freeze

    /// @notice Freeze a campaign (dispute/fraud): blocks donate, release and refund.
    function freeze(uint256 campaignId) external {
        Campaign storage c = _get(campaignId);
        if (msg.sender != c.verifier && msg.sender != owner) revert NotVerifierOrOwner();
        c.frozen = true;
        emit CampaignFrozen(campaignId, msg.sender);
    }

    function unfreeze(uint256 campaignId) external {
        Campaign storage c = _get(campaignId);
        if (msg.sender != c.verifier && msg.sender != owner) revert NotVerifierOrOwner();
        c.frozen = false;
        emit CampaignUnfrozen(campaignId, msg.sender);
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
            address verifier,
            uint64 goal,
            uint64 deadline,
            Status status,
            bool frozen,
            bool verified,
            uint32 donorCount,
            uint16 releasedBps,
            uint256 milestoneCount,
            string memory metadataURI
        )
    {
        Campaign storage c = _get(campaignId);
        return (
            c.organizer,
            c.beneficiary,
            c.verifier,
            c.goal,
            c.deadline,
            c.status,
            c.frozen,
            c.verified,
            c.donorCount,
            c.releasedBps,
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
        returns (uint16 bps, bool released, bool thresholdChecked, ebool thresholdMet, bytes32 evidenceHash)
    {
        Campaign storage c = _get(campaignId);
        if (milestoneIndex >= c.milestones.length) revert MilestoneNotFound();
        Milestone storage m = c.milestones[milestoneIndex];
        return (m.bps, m.released, m.thresholdChecked, m.thresholdMet, m.evidenceHash);
    }

    /// @notice Encrypted total handle. Only organizer + verifier hold ACL access,
    ///         so only they can user-decrypt the exact aggregate off-chain.
    function getEncryptedTotal(uint256 campaignId) external view returns (euint64) {
        return _get(campaignId).total;
    }

    function getEncryptedReleasedTotal(uint256 campaignId) external view returns (euint64) {
        return _get(campaignId).releasedTotal;
    }

    function getEncryptedRefundedTotal(uint256 campaignId) external view returns (euint64) {
        return _get(campaignId).refundedTotal;
    }

    /// @notice Encrypted contribution handle; only that donor holds ACL access.
    function getContribution(uint256 campaignId, address donor) external view returns (euint64) {
        return _get(campaignId).contributions[donor];
    }

    /// @notice Whether `account` holds ACL access to decrypt the encrypted total
    ///         (organizer + verifier by design; donors/strangers: false).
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

    function refundClaimed(uint256 campaignId, address donor) external view returns (bool) {
        return _get(campaignId).refundClaimed[donor];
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

    /// @dev Selective disclosure: contract + organizer + verifier can use/decrypt.
    function _allowAggregate(Campaign storage c, euint64 value) internal {
        FHE.allowThis(value);
        FHE.allow(value, c.organizer);
        FHE.allow(value, c.verifier);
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
