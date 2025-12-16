const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying UserRegistry...");

  const UserRegistry = await hre.ethers.getContractFactory("UserRegistry");
  const userRegistry = await UserRegistry.deploy();

  await userRegistry.waitForDeployment();

  console.log("✅ UserRegistry deployed to:", await userRegistry.getAddress());
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
