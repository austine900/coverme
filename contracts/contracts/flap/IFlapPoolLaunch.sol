// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

/// @notice Minimal Flap Pool Launch interfaces, from docs.flap.sh
///         "Build on the Pool Launch Protocol" (accessed 2026-12-26).
/// @dev Pool Launch Portal is 0x000042108465206185A077Edc3F3fd2b49060000 on
///      BNB Chain and BNB Chain Testnet. This is NOT the bonding-curve
///      Portal or VaultPortal. Before mainnet audit, replace these minimal
///      interfaces with the canonical src/flap files from
///      flap-sh/FlapPoolLaunchVaultExample (docs: copy, do not modify).
interface IFlapPoolLaunchPortal {
    enum FeeSlotType { NONE, DEFLATION, LP_BPS, MARKETING, VAULT, DIVIDEND }
    enum DistributionTarget { NONE, EXPLICIT, VAULT }

    struct FeeConfig { FeeSlotType feeType; uint16 bps; bytes configData; }

    struct CreateTaxTokenParams {
        string name;
        string symbol;
        string meta;
        uint256 totalSupply;
        bytes32 salt;
        address quoteToken;
        uint8 dexId;
        uint256 poolQuote;
        uint256 poolToken;
        uint16 buyTaxRate;
        uint16 sellTaxRate;
        uint32 taxDuration;
        uint32 antiFarmerDuration;
        FeeConfig[] feeConfigs;
        uint8 antiSniperMode;
        uint32 exemptWindow;
        address[] exemptAddrs;
        uint256 creatorBuyQuote;
        bytes32 extensionID;
        bytes extensionData;
        address commissionReceiver;
    }

    struct Distribution {
        DistributionTarget target;
        address strategy;
        uint128 amount;
        bytes configData;
    }

    struct CreatorBuyParams { uint256 minOutputAmount; bytes permitData; }
    struct LauncherRecord { address launcherFactory; }

    event FlapNewLauncherCreated(address launcher, address launcherFactory, address creator, string description);

    function newLauncher(address launcherFactory, bytes calldata data) external payable returns (address launcher);
    function getLauncher(address launcher) external view returns (LauncherRecord memory);
    function launcherFactoryMultiplier(address factory) external view returns (bool enabled, uint16 multiplierBps);
    function launchTaxTokenV2(CreateTaxTokenParams calldata p, Distribution calldata distribution, CreatorBuyParams calldata creatorBuy)
        external payable returns (address token, address pool);
    function lockSalt(bytes32 salt, uint8 kind) external payable;
    function SALT_LOCK_FEE() external view returns (uint256);
}

struct FieldDescriptor { string name; string fieldType; string description; uint8 decimals; }
struct LauncherDataSchema { string description; FieldDescriptor[] fields; bool isArray; }

interface ILauncherFactory {
    function newLauncher(address creator, bytes calldata data) external payable returns (address launcher);
    function factorySpecVersion() external pure returns (string memory);
    function launcherDataSchema() external pure returns (LauncherDataSchema memory);
    function upgradeVaultImplementation(address newImplementation) external;
}

interface IStrategy {
    event FlapDistributionInitialized(address token, uint256 amount);
    function initializeDistribution(address token, uint256 amount, bytes calldata configData, bytes32 salt) external;
}

interface IERC20Minimal {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}
