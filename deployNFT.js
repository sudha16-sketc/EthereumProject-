const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying CodeCraftCertificate NFT...");

  const baseURI = "ipfs://QmYourBaseFolderCID/";

  const [deployer] = await hre.ethers.getSigners();
  console.log("📦 Deploying with:", deployer.address);

  const Certificate = await hre.ethers.getContractFactory("CodeCraftCertificate");
  const certificate = await Certificate.deploy(baseURI);

  await certificate.waitForDeployment();

  const address = await certificate.getAddress();
  console.log("✅ NFT deployed at:", address);
  console.log("👑 Owner:", await certificate.owner());
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
