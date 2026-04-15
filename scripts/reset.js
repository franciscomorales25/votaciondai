const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Script de reset para demostraciones en clase.
 * Redeploya el contrato y actualiza frontend/.env automáticamente.
 */
async function main() {
  console.log("🔄 Reseteando entorno para demostración...\n");

  const [deployer] = await ethers.getSigners();
  console.log(`📋 Deployer: ${deployer.address}`);

  // ─── Configuración ────────────────────────────────────────────
  const electionName = "Elecciones Estudiantiles - Consejo Estudiantil";

  // Minar un bloque para obtener el timestamp real del nodo
  await network.provider.send("evm_mine");
  const block = await ethers.provider.getBlock("latest");
  const now = block.timestamp;
  console.log(`⏱️  Timestamp del nodo: ${new Date(now * 1000).toLocaleString()}`);

  const votingStart = now + 10;          // 10 seg al futuro (pasa el require del contrato)
  const votingEnd   = now + 86400 * 365; // dura 1 año

  // ─── Deploy ───────────────────────────────────────────────────
  console.log("🚀 Desplegando contrato limpio...");
  const VotingDAO = await ethers.getContractFactory("VotingDAO");
  const votingDAO = await VotingDAO.deploy(electionName, votingStart, votingEnd);
  await votingDAO.waitForDeployment();
  const contractAddress = await votingDAO.getAddress();
  console.log(`✅ Contrato en: ${contractAddress}\n`);

  // ─── Candidatos ───────────────────────────────────────────────
  console.log("👥 Agregando candidatos...");
  const candidates = [
    { name: "Francisco Morales", proposal: "Propuesta pendiente" },
    { name: "Kevin Martinez",    proposal: "Propuesta pendiente" },
    { name: "Alejandra M",       proposal: "Propuesta pendiente" },
    { name: "Chepito",           proposal: "Propuesta pendiente" },
    { name: "Claudia",           proposal: "Propuesta pendiente" },
    { name: "Ivonne",            proposal: "Propuesta pendiente" },
  ];

  for (const c of candidates) {
    const tx = await votingDAO.addCandidate(c.name, c.proposal);
    await tx.wait();
    console.log(`   ✓ ${c.name}`);
  }

  // ─── Activar votación de inmediato ───────────────────────────
  await network.provider.send("evm_increaseTime", [15]);
  await network.provider.send("evm_mine");

  // ─── Actualizar frontend/.env ─────────────────────────────────
  const envPath = path.join(__dirname, "../frontend/.env");
  fs.writeFileSync(envPath, `REACT_APP_CONTRACT_ADDRESS=${contractAddress}\n`);
  console.log(`📝 frontend/.env actualizado`);

  // ─── Guardar deployment.json (raíz + frontend/public) ────────
  const deployInfo = JSON.stringify({ contractAddress, electionName, votingStart, votingEnd, deployedAt: new Date().toISOString() }, null, 2);
  fs.writeFileSync(path.join(__dirname, "../deployment.json"), deployInfo);
  fs.writeFileSync(path.join(__dirname, "../frontend/public/deployment.json"), deployInfo);

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║        ✅ LISTO PARA DEMOSTRACIÓN        ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log(`\n   Contrato:     ${contractAddress}`);
  console.log(`   Candidatos:   ${candidates.length} registrados`);
  console.log(`   Estado:       🟢 ACTIVO (votos en cero)\n`);
}

main().catch((err) => { console.error("❌", err); process.exit(1); });
