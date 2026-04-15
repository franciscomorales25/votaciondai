const { ethers, network } = require("hardhat");
const deployInfo = require("../deployment.json");

async function main() {
  const block = await ethers.provider.getBlock("latest");
  console.log(`Block timestamp:  ${block.timestamp} (${new Date(block.timestamp * 1000).toLocaleString()})`);
  console.log(`votingStart:      ${deployInfo.votingStart} (${new Date(deployInfo.votingStart * 1000).toLocaleString()})`);
  console.log(`Diferencia:       ${deployInfo.votingStart - block.timestamp} segundos`);

  if (block.timestamp < deployInfo.votingStart) {
    const diff = deployInfo.votingStart - block.timestamp + 30;
    console.log(`\n⏩ Avanzando ${diff} segundos...`);
    await network.provider.send("evm_increaseTime", [diff]);
    await network.provider.send("evm_mine");
    const newBlock = await ethers.provider.getBlock("latest");
    console.log(`✅ Nuevo timestamp: ${newBlock.timestamp} (${new Date(newBlock.timestamp * 1000).toLocaleString()})`);
  } else {
    console.log(`\n✅ El tiempo ya paso votingStart, el problema es otro.`);
  }
}

main().catch(console.error);
