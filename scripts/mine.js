const { ethers, network } = require("hardhat");

async function main() {
  // Avanzar el tiempo 60 segundos y minar un bloque
  await network.provider.send("evm_increaseTime", [60]);
  await network.provider.send("evm_mine");
  const block = await ethers.provider.getBlock("latest");
  console.log(`✅ Bloque minado. Timestamp: ${new Date(block.timestamp * 1000).toLocaleString()}`);
}

main().catch(console.error);
