const { ethers } = require("hardhat");

/**
 * Script de despliegue para VotingDAO en Sepolia Testnet
 *
 * Uso:
 *   npx hardhat run scripts/deploy.js --network sepolia
 *
 * Variables de entorno requeridas (.env):
 *   PRIVATE_KEY=tu_clave_privada
 *   SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/TU_PROJECT_ID
 */

async function main() {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║    Desplegando VotingDAO en Sepolia      ║");
  console.log("╚══════════════════════════════════════════╝\n");

  // Obtener el deployer
  const [deployer] = await ethers.getSigners();
  console.log(`📋 Deployer: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance: ${ethers.formatEther(balance)} ETH\n`);

  if (balance < ethers.parseEther("0.01")) {
    console.warn("⚠️  ADVERTENCIA: Balance bajo. Consigue ETH de prueba en:");
    console.warn("   https://sepoliafaucet.com/");
    console.warn("   https://faucets.chain.link/sepolia\n");
  }

  // ─── Configuración de la Elección ─────────────────────────────────────────

  const electionName = "Elecciones Estudiantiles 2024 - Consejo Estudiantil";

  // Inicio: inmediato (para pruebas locales)
  const now = Math.floor(Date.now() / 1000);
  const votingStart = now + 10;         // 10 segundos
  const votingEnd = now + 86400;        // 1 día

  console.log("📅 Configuración de la elección:");
  console.log(`   Nombre: ${electionName}`);
  console.log(`   Inicio: ${new Date(votingStart * 1000).toLocaleString()}`);
  console.log(`   Fin:    ${new Date(votingEnd * 1000).toLocaleString()}\n`);

  // ─── Despliegue ───────────────────────────────────────────────────────────

  console.log("🚀 Desplegando contrato...");
  const VotingDAO = await ethers.getContractFactory("VotingDAO");
  const votingDAO = await VotingDAO.deploy(electionName, votingStart, votingEnd);

  await votingDAO.waitForDeployment();
  const contractAddress = await votingDAO.getAddress();

  console.log(`\n✅ VotingDAO desplegado en: ${contractAddress}`);
  console.log(`   https://sepolia.etherscan.io/address/${contractAddress}\n`);

  // ─── Agregar Candidatos de Ejemplo ───────────────────────────────────────

  console.log("👥 Agregando candidatos de ejemplo...");

  const candidates = [
    {
      name: "María González",
      proposal: "WiFi de alta velocidad en todos los edificios y más becas estudiantiles",
    },
    {
      name: "Carlos Mendoza",
      proposal: "Renovación de cafetería y espacios de descanso modernos",
    },
    {
      name: "Laura Sánchez",
      proposal: "Programa de tutorías entre pares y biblioteca 24/7",
    },
  ];

  for (const candidate of candidates) {
    const tx = await votingDAO.addCandidate(candidate.name, candidate.proposal);
    await tx.wait();
    console.log(`   ✓ ${candidate.name} registrado`);
  }

  // ─── Resumen Final ────────────────────────────────────────────────────────

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║           DESPLIEGUE EXITOSO             ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("\n📌 GUARDA ESTA INFORMACIÓN:");
  console.log(`   Contrato: ${contractAddress}`);
  console.log(`   Network:  Sepolia Testnet (Chain ID: 11155111)\n`);
  console.log("📝 Próximos pasos:");
  console.log("   1. Copia la dirección del contrato");
  console.log("   2. Actualiza REACT_APP_CONTRACT_ADDRESS en frontend/.env");
  console.log("   3. Espera 1 hora para que inicie la votación");
  console.log("   4. Ejecuta: cd frontend && npm start\n");

  // Guardar dirección en archivo para el frontend
  const fs = require("fs");
  const deployInfo = {
    contractAddress,
    network: "sepolia",
    deployedAt: new Date().toISOString(),
    electionName,
    votingStart,
    votingEnd,
  };

  fs.writeFileSync(
    "deployment.json",
    JSON.stringify(deployInfo, null, 2)
  );
  console.log("💾 Info guardada en deployment.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error en el despliegue:", error);
    process.exit(1);
  });
