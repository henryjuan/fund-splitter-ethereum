const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying FundSplitter contract...\n");

  const RECIPIENT1_ADDRESS = process.env.RECIPIENT1_ADDRESS;
  const RECIPIENT2_ADDRESS = process.env.RECIPIENT2_ADDRESS;
  const OWNER_ADDRESS = process.env.OWNER_ADDRESS;

  if (!RECIPIENT1_ADDRESS || !RECIPIENT2_ADDRESS || !OWNER_ADDRESS) {
    throw new Error("Please set RECIPIENT1_ADDRESS, RECIPIENT2_ADDRESS, and OWNER_ADDRESS in your .env file");
  }

  console.log("Deployment parameters:");
  console.log("- Recipient 1 (70%):", RECIPIENT1_ADDRESS);
  console.log("- Recipient 2 (30%):", RECIPIENT2_ADDRESS);
  console.log("- Owner:", OWNER_ADDRESS);
  console.log();

  const [deployer] = await ethers.getSigners();
  console.log("Deploying from account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH\n");

  const FundSplitter = await ethers.getContractFactory("FundSplitter");
  
  console.log("Deploying contract...");
  const fundSplitter = await FundSplitter.deploy(
    RECIPIENT1_ADDRESS,
    RECIPIENT2_ADDRESS,
    OWNER_ADDRESS
  );

  console.log("Waiting for deployment...");
  await fundSplitter.waitForDeployment();

  console.log("\n✅ FundSplitter deployed successfully!");
  console.log("Contract address:", await fundSplitter.getAddress());
  console.log("Transaction hash:", fundSplitter.deploymentTransaction().hash);
  
  const receipt = await fundSplitter.deploymentTransaction().wait();
  const deploymentCost = receipt.gasUsed * receipt.gasPrice;
  console.log("Deployment cost:", ethers.formatEther(deploymentCost), "ETH");

  console.log("\n📋 Contract Details:");
  console.log("- Network:", (await ethers.provider.getNetwork()).name);
  console.log("- Block number:", await ethers.provider.getBlockNumber());
  console.log("- Recipient 1:", await fundSplitter.recipient1());
  console.log("- Recipient 2:", await fundSplitter.recipient2());
  console.log("- Owner:", await fundSplitter.owner());

  console.log("\n🔗 Next Steps:");
  console.log("1. Verify contract on Etherscan:");
  console.log(`   npx hardhat verify --network ${hre.network.name} ${await fundSplitter.getAddress()} "${RECIPIENT1_ADDRESS}" "${RECIPIENT2_ADDRESS}" "${OWNER_ADDRESS}"`);
  console.log("2. Send ETH to contract address to test fund splitting");
  console.log("3. Only the owner can use emergency withdrawal and admin functions");

  return {
    contractAddress: await fundSplitter.getAddress(),
    transactionHash: fundSplitter.deploymentTransaction().hash
  };
}

main()
  .then((result) => {
    console.log("\n🎉 Deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });