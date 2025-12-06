import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());
  
  // Configuration - UPDATE THESE VALUES
  const USDC_ADDRESS = process.env.USDC_ADDRESS || "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; // Base USDC
  const PLATFORM_FEE_RECIPIENT = process.env.PLATFORM_FEE_RECIPIENT || deployer.address;
  const PLATFORM_FEE_BPS = 250; // 2.5%
  const ADMIN_1 = process.env.ADMIN_1 || deployer.address;
  const ADMIN_2 = process.env.ADMIN_2 || deployer.address;
  const ADMIN_3 = process.env.ADMIN_3 || deployer.address;
  
  // Deploy SellerStakeVault
  console.log("\nDeploying SellerStakeVault...");
  const SellerStakeVault = await ethers.getContractFactory("SellerStakeVault");
  const sellerStakeVault = await SellerStakeVault.deploy(
    USDC_ADDRESS,
    ethers.ZeroAddress, // Will be updated after factory deployment
    [ADMIN_1, ADMIN_2, ADMIN_3]
  );
  await sellerStakeVault.waitForDeployment();
  console.log("SellerStakeVault deployed to:", await sellerStakeVault.getAddress());
  
  // Deploy MarketplaceEscrowFactory
  console.log("\nDeploying MarketplaceEscrowFactory...");
  const MarketplaceEscrowFactory = await ethers.getContractFactory("MarketplaceEscrowFactory");
  const factory = await MarketplaceEscrowFactory.deploy(
    USDC_ADDRESS,
    await sellerStakeVault.getAddress(),
    PLATFORM_FEE_RECIPIENT,
    PLATFORM_FEE_BPS,
    [ADMIN_1, ADMIN_2, ADMIN_3]
  );
  await factory.waitForDeployment();
  console.log("MarketplaceEscrowFactory deployed to:", await factory.getAddress());
  
  // Update SellerStakeVault with factory address
  console.log("\nUpdating SellerStakeVault factory address...");
  const setFactoryTx = await sellerStakeVault.setEscrowFactory(await factory.getAddress());
  await setFactoryTx.wait();
  console.log("Factory address updated in SellerStakeVault");
  
  console.log("\n=== Deployment Summary ===");
  console.log("SellerStakeVault:", await sellerStakeVault.getAddress());
  console.log("MarketplaceEscrowFactory:", await factory.getAddress());
  console.log("USDC Address:", USDC_ADDRESS);
  console.log("Platform Fee Recipient:", PLATFORM_FEE_RECIPIENT);
  console.log("Platform Fee BPS:", PLATFORM_FEE_BPS);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

