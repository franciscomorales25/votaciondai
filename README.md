# VotingDAO — Elecciones Estudiantiles en Blockchain

Sistema de votaciones estudiantiles construido sobre Ethereum. Los votos son transparentes, inmutables y verificables por cualquier persona.

```
[Estudiante] → [MetaMask] → [Smart Contract en Blockchain]
    vota           firma          registra el voto para siempre
```

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Smart Contract | Solidity 0.8.20 + OpenZeppelin v5 |
| Red local | Hardhat |
| Frontend | React 18 + ethers.js v6 |
| Estilos | TailwindCSS v3 |
| Wallet | MetaMask |

---

## Requisitos previos

- [Node.js](https://nodejs.org/) v18 o superior
- [MetaMask](https://metamask.io/) instalado en el navegador
- Git

---

## Instalación

```bash
# 1. Clonar el repositorio
git clone <URL_DEL_REPO>
cd voting-dao

# 2. Instalar dependencias del contrato
npm install

# 3. Instalar dependencias del frontend
cd frontend
npm install
cd ..

# 4. Compilar el contrato
npx hardhat compile
```

---

## Correr la demo (red local)

Necesitas **3 terminales** abiertas en la carpeta `voting-dao`:

**Terminal 1 — Nodo Hardhat (dejar corriendo)**
```bash
npm run node
```

**Terminal 2 — Deploy del contrato (correr cada vez que quieras resetear)**
```bash
npx hardhat run scripts/reset.js --network localhost
```

**Terminal 3 — Frontend (dejar corriendo)**
```bash
cd frontend
npm start
```

Abre **http://localhost:3000** en el navegador.

> **Nota:** Si el puerto 8545 está ocupado por otra app, cambia el puerto en `hardhat.config.js` y `package.json` (ver sección de configuración abajo).

---

## Configurar MetaMask para la demo

1. Abre MetaMask → **Add a custom network**
2. Ingresa estos datos:

| Campo | Valor |
|-------|-------|
| Nombre de red | Hardhat Local |
| URL RPC | http://127.0.0.1:8545 |
| Chain ID | 1337 |
| Símbolo | ETH |

3. Importa una cuenta de Hardhat (tienen 10,000 ETH de prueba):

```
Account #0: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
Account #1: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
Account #2: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
Account #3: 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
Account #4: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926b
```

MetaMask → click en tu cuenta → **Add account or hardware wallet** → **Import account** → pegar la clave.

---

## Resetear para volver a demostrar

Solo corre Terminal 2:
```bash
npx hardhat run scripts/reset.js --network localhost
```

- Despliega un contrato nuevo con **votos en cero**
- La votación queda **ACTIVA de inmediato**
- El frontend detecta el cambio y **recarga la página solo**
- No hay que tocar el nodo ni el frontend

---

## Cambiar el puerto del nodo (si 8545 está ocupado)

En `hardhat.config.js`:
```js
localhost: {
  url: "http://127.0.0.1:8546",  // cambiar aquí
  chainId: 1337,
}
```

En `package.json`:
```json
"node": "hardhat node --port 8546"
```

Y en MetaMask usar `http://127.0.0.1:8546` como URL RPC.

---

## Estructura del proyecto

```
voting-dao/
│
├── contracts/
│   └── VotingDAO.sol              ← Contrato inteligente (Solidity)
│
├── scripts/
│   ├── reset.js                   ← Reset completo para demo
│   ├── deploy.js                  ← Deploy para Sepolia
│   ├── fixtime.js                 ← Herramienta de debug de timestamps
│   └── mine.js                    ← Mina un bloque manualmente
│
├── test/
│   └── VotingDAO.test.js          ← Tests automatizados
│
├── frontend/
│   ├── public/
│   │   └── deployment.json        ← Dirección activa del contrato (auto-generado)
│   └── src/
│       ├── hooks/
│       │   └── useVotingDAO.js    ← Lógica de conexión blockchain
│       └── components/
│           ├── AdminPanel.jsx     ← Panel del administrador
│           ├── VoterPanel.jsx     ← Pantalla de votación
│           └── Results.jsx        ← Gráficos de resultados
│
├── hardhat.config.js              ← Configuración del nodo
├── deployment.json                ← Info del último deploy (auto-generado)
└── demo.ps1                       ← Script todo-en-uno (Windows)
```

---

## Cómo funciona

### Los estados de la elección

```
🟢 ACTIVO  ──►  🔴 TERMINADO
```

La demo arranca siempre en **ACTIVO** con votación válida por 1 año.

### Una wallet = un voto

```solidity
require(!hasVoted[msg.sender], "Ya has emitido tu voto");
hasVoted[msg.sender] = true;
```

`msg.sender` es la dirección de quien firma — imposible de falsificar sin la clave privada.

### La dirección del contrato

Después de cada `reset.js`, el contrato se despliega en una dirección nueva. El frontend la lee automáticamente desde `/deployment.json` — no hay que configurar nada manualmente.

---

## Deploy en Sepolia Testnet (opcional)

```bash
# 1. Crear .env con tus credenciales
cp .env.example .env
```

Edita `.env`:
```env
PRIVATE_KEY=tu_clave_privada_sin_0x
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/TU_PROJECT_ID
```

```bash
# 2. Conseguir ETH de prueba
# https://sepoliafaucet.com/
# https://faucets.chain.link/sepolia

# 3. Deploy
npm run deploy:sepolia

# 4. Actualizar frontend/.env con la dirección del contrato
echo "REACT_APP_CONTRACT_ADDRESS=0xTU_CONTRATO" > frontend/.env
```

---

## Tests

```bash
npm test                  # Tests básicos
npm run test:gas          # Con reporte de gas
npm run test:coverage     # Con cobertura de código
```

---

## Seguridad

| Vulnerabilidad | Mitigación |
|---------------|-----------|
| Reentrancy attack | `ReentrancyGuard` de OpenZeppelin |
| Integer overflow | Solidity ≥0.8 tiene overflow checks nativos |
| Acceso no autorizado | Modificador `onlyAdmin` |
| Doble voto | Mapping `hasVoted[address]` |
| Candidato inválido | Verificación `exists` + rango válido |

---

## Autor

**Francisco Morales**
- GitHub: [@franciscomorales25](https://github.com/franciscomorales25)

---

## Licencia

Copyright (c) 2026 Francisco Morales — Todos los derechos reservados.
Ver archivo [LICENSE](./LICENSE) para más detalles.
