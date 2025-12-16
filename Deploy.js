const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("🚀 Deploying CodeCraftToken with:", deployer.address);

  const initialSupply = 1000; // whole tokens

  const Token = await hre.ethers.getContractFactory("CodeCraftToken");
  const token = await Token.deploy(initialSupply);

  await token.waitForDeployment();

  const tokenAddress = await token.getAddress();
  console.log("✅ CodeCraftToken deployed to:", tokenAddress);

  return tokenAddress;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
