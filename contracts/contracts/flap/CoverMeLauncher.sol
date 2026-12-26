// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {IFlapPoolLaunchPortal, IStrategy, IERC20Minimal} from "./IFlapPoolLaunch.sol";

/// @title CoverMeLauncher — private crowdfunding as a Flap Pool Launch Launcher
/// @notice One campaign = one Launcher. Donors contribute BNB anonymously
///         (display identity is opt-in off-chain; no amount is ever emitted
///         in an event or shown in a leaderboard). When the target is met,
///         the Launcher launches a campaign support token through Flap's
///         Pool Launch Portal (`launchTaxTokenV2`): part of the raise seeds
///         the DEX pool, the rest stays in milestone escrow for the
///         beneficiary, and donors claim support tokens pro-rata as a
///         receipt/reward (not an investment promise). Campaigns are live
///         immediately — no approval or verifier gate. Milestones are a
///         public spending plan (display only), never a payout gate. If the
///         deadline passes below target there is NO donor refund: settle()
///         launches if the Flap creation floor is met, otherwise pays
///         everything raised directly to the beneficiary.
/// @dev Honest privacy limits: contribution tx value, wallet addresses and
///      timing are public on-chain (BNB rail). Amount *display* privacy and
///      anonymous participation are enforced by the app/events; true amount
///      confidentiality is the Zama FHE escrow rail in ../CoverMe.sol,
///      kept as a supporting privacy layer. Tax revenue slot (MARKETING)
///      routes to the beneficiary. Mainnet: factory must be audited/enabled
///      by Flap first; testnet creation can be tested before enablement.
contract CoverMeLauncher is IStrategy {
    struct Config {
        string name;          // support token name
        string symbol;
        string meta;          // metadata CID
        string titleEn;
        string summaryEn;
        address beneficiary;  // institution/person paid at payout + tax slot
        uint256 targetRaise;  // wei
        uint64 deadline;
        uint16 poolBps;       // share of raise seeding Flap pool (rest = escrow)
        uint16 poolTokenBps;  // share of supply into pool (rest = donor reserve)
        uint16[] milestoneBps; // public spending-plan shares (display only), sum 10000
        bytes32 salt;         // token address must end in 7777 (Flap rule)
        uint256 totalSupply;
    }

    IFlapPoolLaunchPortal public immutable portal;
    address public immutable creator;
    Config public config;

    uint256 private _totalRaised;
    uint32 public donorCount;
    bool public launched;
    bool public paidOut; // beneficiary paid (escrow claim or direct settle)
    address public supportToken;
    address public pool;
    uint256 public escrowTotal;
    uint256 public reserveReceived;

    mapping(address => uint256) private _contributions;
    mapping(address => bytes32) public commitments; // hash(amount,salt,donor) receipt proof
    mapping(address => bool) private _claimed;

    uint256 private _lock = 1;
    modifier nonReentrant() { require(_lock == 1, "reentrant"); _lock = 2; _; _lock = 1; }

    event Contributed(address indexed donor, uint32 donorCount); // no amount, ever
    event CampaignLaunched(address indexed token, address indexed pool);
    event BeneficiaryPaid(address indexed beneficiary, bool viaLaunch);
    event SupportClaimed(address indexed donor);

    constructor(address portal_, address creator_, Config memory cfg) {
        require(portal_ != address(0) && cfg.beneficiary != address(0), "zero addr");
        require(cfg.targetRaise > 0 && cfg.deadline > block.timestamp, "bad target/deadline");
        require(cfg.poolBps > 0 && cfg.poolBps < 10_000, "bad poolBps");
        require(cfg.poolTokenBps >= 1_000 && cfg.poolTokenBps <= 9_500, "bad poolTokenBps");
        require(cfg.milestoneBps.length > 0 && cfg.milestoneBps.length <= 10, "bad milestones");
        uint256 sum;
        for (uint256 i = 0; i < cfg.milestoneBps.length; i++) sum += cfg.milestoneBps[i];
        require(sum == 10_000, "milestones != 10000");
        portal = IFlapPoolLaunchPortal(portal_);
        creator = creator_;
        config = cfg;
    }

    receive() external payable {}

    /// @notice Flap Launcher description JSON v1 (docs spec: v is only number).
    function description() external view returns (string memory) {
        return string(abi.encodePacked(
            '{"v":1,"name":"', config.name, '","symbol":"', config.symbol,
            '","quoteToken":"0x0000000000000000000000000000000000000000","targetRaise":"',
            _toString(config.targetRaise), '","poolTokenRatio":"', _toString(uint256(config.poolTokenBps) * 1e14), '","titleZh":"CoverMe","titleEn":"',
            config.titleEn, '","summaryZh":"CoverMe","summaryEn":"', config.summaryEn, '"}'
        ));
    }

    function progressBps() external view returns (uint256) {
        uint256 p = (_totalRaised * 10_000) / config.targetRaise;
        return p > 10_000 ? 10_000 : p;
    }

    function myContribution() external view returns (uint256) { return _contributions[msg.sender]; }

    /// @param commitment keccak256(abi.encode(amount, salt, donor)) — private receipt proof.
    function contribute(bytes32 commitment) external payable nonReentrant {
        require(!launched && !paidOut, "closed");
        require(block.timestamp <= config.deadline, "past deadline");
        require(msg.value > 0, "zero");
        if (_contributions[msg.sender] == 0) donorCount++;
        _contributions[msg.sender] += msg.value;
        _totalRaised += msg.value;
        commitments[msg.sender] = commitment;
        emit Contributed(msg.sender, donorCount);
    }

    /// @notice Launch support token via Flap Portal once target met.
    /// @dev Anyone may trigger; no approval. Pool quote = poolBps share of
    ///      raise; remainder is beneficiary payout escrow, claimable via
    ///      claimPayout() with no milestone/verifier gate. Creation floor
    ///      checked once at launch vs pool quote USD; contributions may
    ///      accumulate over days before launch.
    function launch() external nonReentrant returns (address token, address pool_) {
        require(!launched && !paidOut, "closed");
        require(_totalRaised >= config.targetRaise, "target not met");
        return _launch();
    }

    function _launch() internal returns (address token, address pool_) {
        launched = true;
        uint256 poolQuote = (_totalRaised * config.poolBps) / 10_000;
        escrowTotal = _totalRaised - poolQuote;
        uint256 poolToken = (config.totalSupply * config.poolTokenBps) / 10_000;
        IFlapPoolLaunchPortal.FeeConfig[] memory fees = new IFlapPoolLaunchPortal.FeeConfig[](2);
        fees[0] = IFlapPoolLaunchPortal.FeeConfig(
            IFlapPoolLaunchPortal.FeeSlotType.MARKETING, 8000, abi.encode(config.beneficiary));
        fees[1] = IFlapPoolLaunchPortal.FeeConfig(
            IFlapPoolLaunchPortal.FeeSlotType.LP_BPS, 2000, "");
        IFlapPoolLaunchPortal.CreateTaxTokenParams memory p = IFlapPoolLaunchPortal.CreateTaxTokenParams({
            name: config.name, symbol: config.symbol, meta: config.meta,
            totalSupply: config.totalSupply, salt: config.salt,
            quoteToken: address(0), dexId: 0,
            poolQuote: poolQuote, poolToken: poolToken,
            buyTaxRate: 300, sellTaxRate: 300,
            taxDuration: 365 days, antiFarmerDuration: 1 days,
            feeConfigs: fees, antiSniperMode: 0, exemptWindow: 0,
            exemptAddrs: new address[](0), creatorBuyQuote: 0,
            extensionID: bytes32(0), extensionData: "", commissionReceiver: address(0)
        });
        IFlapPoolLaunchPortal.Distribution memory dist = IFlapPoolLaunchPortal.Distribution({
            target: IFlapPoolLaunchPortal.DistributionTarget.EXPLICIT,
            strategy: address(this),
            amount: uint128(config.totalSupply - poolToken),
            configData: ""
        });
        (token, pool_) = portal.launchTaxTokenV2{value: poolQuote}(
            p, dist, IFlapPoolLaunchPortal.CreatorBuyParams(0, ""));
        supportToken = token;
        pool = pool_;
        emit CampaignLaunched(token, pool_);
    }

    /// @notice Flap reserve hand-off: Portal approves + calls this (EXPLICIT).
    function initializeDistribution(address token, uint256 amount, bytes calldata, bytes32) external override {
        require(msg.sender == address(portal), "only portal");
        require(reserveReceived == 0, "once");
        reserveReceived = amount;
        require(IERC20Minimal(token).transferFrom(msg.sender, address(this), amount), "pull failed");
        emit FlapDistributionInitialized(token, amount);
    }

    /// @notice Donor claims support tokens pro-rata. Receipt/reward only.
    function claimSupport() external nonReentrant {
        require(launched && reserveReceived > 0, "not launched");
        require(!_claimed[msg.sender] && _contributions[msg.sender] > 0, "nothing to claim");
        _claimed[msg.sender] = true;
        uint256 share = (reserveReceived * _contributions[msg.sender]) / _totalRaised;
        require(IERC20Minimal(supportToken).transfer(msg.sender, share), "transfer failed");
        emit SupportClaimed(msg.sender);
    }

    /// @notice Pay beneficiary escrow after launch. Anyone may trigger;
    ///         funds only ever go to beneficiary. No approval/milestone gate.
    function claimPayout() external nonReentrant {
        require(launched && !paidOut, "no payout");
        paidOut = true;
        uint256 amount = escrowTotal;
        escrowTotal = 0;
        (bool ok, ) = config.beneficiary.call{value: amount}("");
        require(ok, "pay failed");
        emit BeneficiaryPaid(config.beneficiary, true);
    }

    /// @notice Deadline settlement, goal met or not — beneficiary keeps
    ///         what was raised; donors are never refunded. If not yet
    ///         launched, try Flap launch (succeeds only if creation floor
    ///         met): escrow then claimable via claimPayout(). If launch
    ///         reverts (below floor), pay everything raised directly.
    function settle() external nonReentrant {
        require(block.timestamp > config.deadline, "before deadline");
        require(!paidOut, "paid");
        if (launched) {
            paidOut = true;
            uint256 amt = escrowTotal; escrowTotal = 0;
            (bool ok2, ) = config.beneficiary.call{value: amt}("");
            require(ok2, "pay failed");
            emit BeneficiaryPaid(config.beneficiary, true);
            return;
        }
        // External self-call so a floor revert can be caught. Guard flag
        // via launched check inside tryLaunch; reentrancy lock held here,
        // so tryLaunch must not use nonReentrant.
        try this.tryLaunch() returns (address, address) {
            paidOut = true;
            uint256 amt = escrowTotal; escrowTotal = 0;
            (bool ok3, ) = config.beneficiary.call{value: amt}("");
            require(ok3, "pay failed");
            emit BeneficiaryPaid(config.beneficiary, true);
        } catch {
            launched = false;
            escrowTotal = 0;
            paidOut = true;
            uint256 amount = address(this).balance;
            (bool ok, ) = config.beneficiary.call{value: amount}("");
            require(ok, "pay failed");
            emit BeneficiaryPaid(config.beneficiary, false);
        }
    }

    /// @dev Only callable by this contract (from settle) to catch floor revert.
    function tryLaunch() external returns (address token, address pool_) {
        require(msg.sender == address(this), "only self");
        require(!launched && !paidOut && _totalRaised > 0, "closed");
        return _launch();
    }

    function _toString(uint256 v) internal pure returns (string memory) {
        if (v == 0) return "0";
        uint256 t = v; uint256 digits;
        while (t != 0) { digits++; t /= 10; }
        bytes memory b = new bytes(digits);
        while (v != 0) { digits--; b[digits] = bytes1(uint8(48 + v % 10)); v /= 10; }
        return string(b);
    }
}
