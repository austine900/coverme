import { ethers } from "hardhat";
import * as fs from "fs";

/**
 * CoverMe Flap live proof: deploy factory -> Portal.newLauncher ->
 * contribute -> launchTaxTokenV2 -> claim -> milestone.
 * Env: TARGET_BNB (default 0.05), POOL_BPS (3000), SALT_HEX optional.
 * Writes flap-proof.json (no secrets). Chain must be 97 (or local fork of 97).
 */
const PORTAL = "0x000042108465206185A077Edc3F3fd2b49060000";
const PORTAL_ABI = [
  "function newLauncher(address,bytes) payable returns(address)",
  "function getLauncher(address) view returns(tuple(address launcherFactory))",
  "function SALT_LOCK_FEE() view returns(uint256)",
  "event FlapNewLauncherCreated(address launcher,address launcherFactory,address creator,string description)",
];

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) throw new Error("No signer: set BSC_TESTNET_PRIVATE_KEY");
  const net = await ethers.provider.getNetwork();
  const bal = await ethers.provider.getBalance(deployer.address);
  console.log(`chain=${net.chainId} wallet=${deployer.address} bal=${ethers.formatEther(bal)} tBNB`);
  if (bal === 0n) throw new Error("Wallet has 0 tBNB - fund via faucet first");

  const target = ethers.parseEther(process.env.TARGET_BNB ?? "0.05");
  const proof: any = { chainId: Number(net.chainId), wallet: deployer.address, portal: PORTAL, targetBnb: ethers.formatEther(target), steps: [] };
  const rec = async (name: string, tx: any) => {
    const r = await tx.wait();
    proof.steps.push({ name, tx: r.hash, block: r.blockNumber, gasUsed: r.gasUsed.toString(), status: r.status });
    console.log(`${name}: ${r.hash} gas=${r.gasUsed} https://testnet.bscscan.com/tx/${r.hash}`);
    return r;
  };

  const Factory = await ethers.getContractFactory("CoverMeLauncherFactory");
  const factory = await Factory.deploy(PORTAL);
  await rec("deployFactory", factory.deploymentTransaction());
  proof.factory = await factory.getAddress();
  console.log("factory", proof.factory);

  const now = (await ethers.provider.getBlock("latest"))!.timestamp;
  // Mine salt so predicted token (EIP-1167 clone of Flap tax token impl,
  // CREATE2 deployer=Portal) ends in 7777, as Portal requires.
  const TOKEN_IMPL = "0x7777c57ff7dc441c1715b2e36fa581c48B782222";
  const cloneInit = "0x3d602d80600a3d3981f3363d3d373d3d3d363d73" + TOKEN_IMPL.slice(2).toLowerCase() + "5af43d82803e903d91602b57fd5bf3";
  const initHash = ethers.keccak256(cloneInit);
  let salt = process.env.SALT_HEX ?? "";
  if (!salt) {
    for (let i = 0; ; i++) {
      const cand = ethers.keccak256(ethers.toUtf8Bytes(`coverme-${deployer.address}-${i}`));
      const predicted = ethers.getCreate2Address(PORTAL, cand, initHash);
      if (predicted.toLowerCase().endsWith("7777")) { salt = cand; proof.predictedToken = predicted; console.log(`mined salt i=${i} token=${predicted}`); break; }
    }
  }
  proof.salt = salt;
  const cfg = {
    name: "CoverMe Support", symbol: "COVER", meta: "ipfs://coverme-demo",
    titleEn: "Private giving. Public proof.",
    summaryEn: "Anonymous donors fund a verified need. Milestone escrow pays the beneficiary directly.",
    beneficiary: deployer.address, verifier: deployer.address,
    targetRaise: target, deadline: BigInt(now + 7 * 86400),
    poolBps: Number(process.env.POOL_BPS ?? 3000), milestoneBps: [4000, 6000],
    salt, totalSupply: ethers.parseEther("1000000"),
  };
  const coder = ethers.AbiCoder.defaultAbiCoder();
  const cfgType = "tuple(string,string,string,string,string,address,address,uint256,uint64,uint16,uint16[],bytes32,uint256)";
  const data = coder.encode([cfgType], [[cfg.name, cfg.symbol, cfg.meta, cfg.titleEn, cfg.summaryEn,
    cfg.beneficiary, cfg.verifier, cfg.targetRaise, cfg.deadline, cfg.poolBps, cfg.milestoneBps, cfg.salt, cfg.totalSupply]]);

  const portal = new ethers.Contract(PORTAL, PORTAL_ABI, deployer);
  const tx = await portal.newLauncher(proof.factory, data);
  const receipt = await rec("portal.newLauncher", tx);
  let launcherAddr = "";
  for (const log of receipt.logs) {
    try { const p = portal.interface.parseLog(log); if (p?.name === "FlapNewLauncherCreated") launcherAddr = p.args[0]; } catch {}
  }
  if (!launcherAddr) launcherAddr = await factory.launchers(0);
  proof.launcher = launcherAddr;
  console.log("launcher", launcherAddr, "record", await portal.getLauncher(launcherAddr));

  const launcher = await ethers.getContractAt("CoverMeLauncher", launcherAddr);
  console.log("description", await launcher.description());
  await rec("contribute", await launcher.contribute(ethers.keccak256(ethers.toUtf8Bytes("coverme-commitment-1")), { value: target }));
  console.log("progressBps", (await launcher.progressBps()).toString(), "donorCount", (await launcher.donorCount()).toString());

  try {
    await rec("launchTaxTokenV2", await launcher.launch());
    proof.launched = true;
    proof.supportToken = await launcher.supportToken();
    proof.pool = await launcher.pool();
    proof.escrowTotal = ethers.formatEther(await launcher.escrowTotal());
    proof.reserveReceived = ethers.formatEther(await launcher.reserveReceived());
    console.log("token", proof.supportToken, "pool", proof.pool, "escrow", proof.escrowTotal);
    await rec("claimSupport", await launcher.claimSupport());
    await rec("releaseMilestone0", await launcher.releaseMilestone(0, ethers.keccak256(ethers.toUtf8Bytes("evidence"))));
  } catch (e: any) {
    proof.launched = false;
    proof.launchError = e.shortMessage ?? e.reason ?? e.message;
    console.log("LAUNCH FAILED:", proof.launchError);
    // static call to capture revert data
    try { await launcher.launch.staticCall(); } catch (e2: any) {
      proof.launchRevertData = e2.data ?? null;
      console.log("revert data", proof.launchRevertData, e2.shortMessage ?? e2.message);
    }
  }
  fs.writeFileSync("flap-proof.json", JSON.stringify(proof, null, 2));
  console.log("wrote flap-proof.json");
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
