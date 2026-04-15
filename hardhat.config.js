require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },

  networks: {
    // Red local para desarrollo y tests
    hardhat: {
      chainId: 1337,
    },

    // Nodo local corriendo (npm run node)
    localhost: {
      url: "http://127.0.0.1:8546",
      chainId: 1337,
    },

    // Sepolia Testnet
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts:
        process.env.PRIVATE_KEY !== undefined
          ? [`0x${process.env.PRIVATE_KEY}`]
          : [],
      chainId: 11155111,
      gasPrice: "auto",
    },
  },

  // Verificación en Etherscan (opcional)
  etherscan: {
    apiKey: {
      sepolia: process.env.ETHERSCAN_API_KEY || "",
    },
  },

  // Reportes de gas
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
  },
};
