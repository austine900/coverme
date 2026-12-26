// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ILauncherFactory, LauncherDataSchema, FieldDescriptor} from "./IFlapPoolLaunch.sol";
import {CoverMeLauncher} from "./CoverMeLauncher.sol";

/// @notice Flap Pool Launch Launcher Factory for CoverMe campaigns.
/// @dev Portal-only creation (docs: Launcher always created through Portal,
///      never factory directly). Immutable launchers: upgrade reverts
///      (example README: factory with immutable Launchers reverts).
///      Mainnet requires Flap audit + enablement; BSC testnet can be tested
///      before enablement via /create/launcher?chain=bnb-testnet&factory=…
///      Before audit, rebase onto canonical LauncherFactoryBase from
///      flap-sh/FlapPoolLaunchVaultExample src/flap (immutable directory).
contract CoverMeLauncherFactory is ILauncherFactory {
    address public immutable portal;
    address[] public launchers;
    event CoverMeLauncherCreated(address indexed launcher, address indexed creator);

    constructor(address portal_) { require(portal_ != address(0), "zero portal"); portal = portal_; }

    function newLauncher(address creator, bytes calldata data) external payable override returns (address launcher) {
        require(msg.sender == portal, "only portal");
        CoverMeLauncher.Config memory cfg = abi.decode(data, (CoverMeLauncher.Config));
        CoverMeLauncher l = new CoverMeLauncher(portal, creator, cfg);
        launcher = address(l);
        launchers.push(launcher);
        emit CoverMeLauncherCreated(launcher, creator);
    }

    function factorySpecVersion() external pure override returns (string memory) { return "lf-v1"; }

    function launcherDataSchema() external pure override returns (LauncherDataSchema memory schema) {
        schema.description = "Create a CoverMe private fundraising campaign (Flap Pool Launch Launcher)";
        schema.isArray = false;
        schema.fields = new FieldDescriptor[](8);
        schema.fields[0] = FieldDescriptor("name", "string", "Support token name", 0);
        schema.fields[1] = FieldDescriptor("symbol", "string", "Support token symbol", 0);
        schema.fields[2] = FieldDescriptor("meta", "metadata", "Token details", 0);
        schema.fields[3] = FieldDescriptor("beneficiary", "address", "Beneficiary wallet (hospital/school/person)", 0);
        schema.fields[4] = FieldDescriptor("targetRaise", "amount:BNB", "Raise target (beneficiary paid whatever is raised; no refund, no approval)", 18);
        schema.fields[5] = FieldDescriptor("deadline", "time", "Deadline (settle pays beneficiary)", 0);
        schema.fields[6] = FieldDescriptor("poolBps", "uint16", "Share of raise seeding Flap pool (bps, default 5500)", 0);
        schema.fields[7] = FieldDescriptor("poolTokenBps", "uint16", "Share of supply into pool (bps, default 9000)", 0);
    }

    function upgradeVaultImplementation(address) external pure override {
        revert("immutable launchers");
    }

    function launcherCount() external view returns (uint256) { return launchers.length; }
}
