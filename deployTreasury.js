const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("🚀 Deploying GameTreasury with:", deployer.address);

  // ⚠️ Get token address dynamically (recommended)
  const tokenAddress = process.env.TOKEN_ADDRESS;
  if (!tokenAddress) {
    throw new Error("❌ TOKEN_ADDRESS not set in .env");
  }

  const Treasury = await hre.ethers.getContractFactory("GameTreasury");
  const treasury = await Treasury.deploy(tokenAddress, deployer.address);

  await treasury.waitForDeployment();

  console.log("✅ GameTreasury deployed to:", await treasury.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
