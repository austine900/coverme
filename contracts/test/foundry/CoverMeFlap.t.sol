// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {Test} from "forge-std/Test.sol";
import {CoverMeLauncher} from "../../contracts/flap/CoverMeLauncher.sol";
import {CoverMeLauncherFactory} from "../../contracts/flap/CoverMeLauncherFactory.sol";
import {MockFlapPortal, MockSupportToken} from "../../contracts/mocks/MockFlapPortal.sol";

contract CoverMeFlapTest is Test {
    MockFlapPortal portal;
    CoverMeLauncherFactory factory;
    address creator = makeAddr("creator");
    address beneficiary = makeAddr("hospital");
    address verifier = makeAddr("verifier");
    address donor1 = makeAddr("donor1");
    address donor2 = makeAddr("donor2");

    function setUp() public {
        portal = new MockFlapPortal();
        factory = new CoverMeLauncherFactory(address(portal));
        vm.deal(donor1, 10 ether); vm.deal(donor2, 10 ether); vm.deal(creator, 1 ether);
    }
    function _cfg(uint256 target) internal view returns (CoverMeLauncher.Config memory cfg) {
        uint16[] memory bps = new uint16[](2); bps[0] = 4000; bps[1] = 6000;
        cfg = CoverMeLauncher.Config("Cover Funke", "CFUNKE", "ipfs://meta", "Private giving. Public proof.",
            "Anonymous donors fund a verified need. Milestone escrow pays the hospital directly.",
            beneficiary, verifier, target, uint64(block.timestamp + 7 days), 3000, bps,
            bytes32(uint256(0x7777)), 1_000_000 ether);
    }
    function _create(uint256 target) internal returns (CoverMeLauncher l) {
        vm.prank(creator);
        address a = portal.newLauncher(address(factory), abi.encode(_cfg(target)));
        l = CoverMeLauncher(payable(a));
    }
    function testCreateViaPortalDescription() public {
        CoverMeLauncher l = _create(2 ether);
        assertEq(portal.getLauncher(address(l)).launcherFactory, address(factory));
        assertEq(factory.factorySpecVersion(), "lf-v1");
        bytes memory d = bytes(l.description());
        assertTrue(d.length > 50);
    }
    function testFactoryPortalOnly() public {
        vm.expectRevert(bytes("only portal"));
        factory.newLauncher(creator, abi.encode(_cfg(1 ether)));
    }
    function testContributeLaunchClaimMilestone() public {
        CoverMeLauncher l = _create(2 ether);
        vm.prank(donor1); l.contribute{value: 1.5 ether}(keccak256("c1"));
        vm.prank(donor2); l.contribute{value: 0.5 ether}(keccak256("c2"));
        assertEq(l.progressBps(), 10000);
        assertEq(l.donorCount(), 2);
        (address token, ) = l.launch();
        assertTrue(l.launched());
        assertEq(l.escrowTotal(), 1.4 ether); // 70% escrow, 30% pool seed
        assertEq(l.reserveReceived(), 500_000 ether);
        vm.prank(donor1); l.claimSupport();
        assertEq(MockSupportToken(token).balanceOf(donor1), 375_000 ether);
        uint256 before = beneficiary.balance;
        vm.prank(verifier); l.releaseMilestone(0, keccak256("bill"));
        assertEq(beneficiary.balance - before, 0.56 ether);
    }
    function testRefundIfMissed() public {
        CoverMeLauncher l = _create(5 ether);
        vm.prank(donor1); l.contribute{value: 1 ether}(keccak256("c1"));
        vm.warp(block.timestamp + 8 days);
        l.markFailed();
        uint256 before = donor1.balance;
        vm.prank(donor1); l.refund();
        assertEq(donor1.balance - before, 1 ether);
    }
    function testLaunchBeforeTargetReverts() public {
        CoverMeLauncher l = _create(5 ether);
        vm.expectRevert(bytes("target not met"));
        l.launch();
    }
}
