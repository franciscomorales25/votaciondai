# VotingDAO — Guía Completa del Proyecto

Sistema de votaciones estudiantiles construido sobre blockchain (Ethereum). Los votos son transparentes, inmutables y verificables por cualquier persona.

---

## ¿Cómo funciona en una línea?

```
[Estudiante] → [MetaMask] → [Smart Contract en Blockchain]
    vota           firma          registra el voto para siempre
```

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
│   ├── fixtime.js                 ← Avanza el reloj del nodo manualmente
│   └── mine.js                   ← Mina un bloque vacío
│
├── frontend/
│   ├── public/
│   │   └── deployment.json        ← Dirección activa del contrato (auto-generado)
│   └── src/
│       ├── hooks/
│       │   └── useVotingDAO.js    ← Toda la lógica de conexión blockchain
│       └── components/
│           ├── AdminPanel.jsx     ← Panel del administrador
│           ├── VoterPanel.jsx     ← Pantalla de votación
│           └── Results.jsx        ← Gráficos de resultados
│
├── hardhat.config.js              ← Configuración del nodo local
├── deployment.json                ← Info del último deploy (auto-generado)
└── demo.ps1                       ← Script todo-en-uno para iniciar la demo
```

---

## Iniciar la demo (forma correcta)

### Opción A — Script automático (recomendado)

1. Abre el Explorador de Windows
2. Ve a `C:\Users\fmora\co\voting-dao`
3. Click derecho en `demo.ps1` → **"Ejecutar con PowerShell"**

El script hace todo solo:
- Mata procesos viejos en puertos 8545 y 3000
- Arranca el nodo Hardhat
- Despliega el contrato y registra candidatos
- Abre el frontend

---

### Opción B — Manual (3 terminales)

```
Terminal 1 — dejar corriendo siempre
cd voting-dao
npm run node

Terminal 2 — correr solo al resetear
cd voting-dao
npx hardhat run scripts/reset.js --network localhost

Terminal 3 — dejar corriendo siempre
cd voting-dao/frontend
npm start
```

**Orden obligatorio:** Terminal 1 → Terminal 2 → Terminal 3

---

## Resetear para volver a demostrar

Solo correr Terminal 2:
```bash
npx hardhat run scripts/reset.js --network localhost
```

- **No** hay que reiniciar el nodo (Terminal 1)
- **No** hay que reiniciar el frontend (Terminal 3)
- El frontend detecta el reset automáticamente en ~5 segundos

---

## Estado de la demo

Al correr `reset.js` la votación queda **ACTIVA de inmediato** con votos en cero:
```
✅ Contrato:     0x5FbDB2315678afecb367f032d93F642f64180aa3
   Candidatos:   6 registrados
   Estado:       🟢 ACTIVO (votos en cero)
```

| Estado | Cuándo ocurre |
|--------|--------------|
| 🟢 ACTIVO | Siempre al correr `reset.js` |
| 🔴 TERMINADO | Solo en producción real (la demo dura 1 año) |

---

## Los estados de la elección

### 🟢 ACTIVO

La ventana de votación está abierta.

**Código que protege el voto:**
```solidity
modifier votingActive() {
    require(block.timestamp >= votingStart, "La votacion aun no ha comenzado");
    require(block.timestamp <= votingEnd,   "La votacion ha finalizado");
    _;
}

function vote(uint256 _candidateId) external nonReentrant votingActive {
    require(!hasVoted[msg.sender], "Ya has emitido tu voto");
    // ...
    hasVoted[msg.sender] = true;
    candidates[_candidateId].voteCount++;
}
```

---

### 🔴 TERMINADO

La votación cerró. Nadie puede modificar nada.

**Código:**
```solidity
} else if (block.timestamp <= votingEnd) {
    status = 1; // Activa
} else {
    status = 2; // Finalizada
}
```

---

## ¿Por qué no se puede votar doble?

```solidity
// 1. Al votar, se marca la wallet como "ya votó"
hasVoted[msg.sender] = true;

// 2. Al intentar votar de nuevo, el contrato lo rechaza
require(!hasVoted[msg.sender], "Ya has emitido tu voto");
```

`msg.sender` es la dirección de la wallet que firma la transacción. **No se puede falsificar** — es criptográficamente imposible sin la clave privada.

| Intento de trampa | Por qué falla |
|---|---|
| Votar 2 veces con la misma wallet | `hasVoted` ya es `true` → transacción revertida |
| Modificar el frontend | El contrato valida en blockchain, no en el frontend |
| Hackear la "base de datos" | No hay base de datos — todo vive en blockchain |
| El admin votar por otros | `msg.sender` no se puede falsificar |

**Para votar de nuevo:** importar otra cuenta en MetaMask (cada cuenta es una identidad distinta).

---

## Para votar con otra cuenta

Cada reset genera un contrato nuevo con votos en cero para todas las cuentas.

Si quieres votar de nuevo **sin resetear**, importa otra cuenta de Hardhat en MetaMask:

- MetaMask → click en tu cuenta → **Add account or hardware wallet** → **Import account**
- Pegar una de estas claves privadas (solo válidas en la red local):

```
Account #1: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
Account #2: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
Account #3: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
Account #4: 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
Account #5: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926b
```

Cada cuenta tiene 10,000 ETH de prueba (sin valor real).

---

## La dirección del contrato

La dirección del contrato desplegado es siempre la misma:
```
0x5FbDB2315678afecb367f032d93F642f64180aa3
```

**¿Por qué siempre es la misma?**

En Ethereum, la dirección de un contrato se calcula así:
```
dirección = keccak256(deployer_address + nonce)
```

- `deployer` = siempre la primera cuenta de Hardhat (`0xf39F...2266`)
- `nonce` = `0` porque `hardhat_reset` reinicia el contador a cero cada vez

Resultado: **siempre cae en la misma dirección**, sin excepción.

**Nunca tienes que cambiarla.** El frontend la lee en tiempo real desde `/deployment.json` — si por alguna razón cambiara, se actualizaría solo.

---

## Cómo funciona el tiempo en blockchain

```
block.timestamp ≠ reloj de tu PC
block.timestamp = hora del último bloque minado en la blockchain
```

En Ethereum real, los validadores minan bloques cada ~12 segundos y el tiempo avanza solo.

En **Hardhat local**, solo se mina un bloque cuando alguien hace una transacción (votar, agregar candidato). El contrato de la demo tiene `votingEnd` fijado a 1 año en el futuro, así que nunca expira durante una clase.

**Código en `hardhat.config.js`:**
```javascript
hardhat: {
  chainId: 1337, // solo mina al recibir transacciones
}
```

---

## Cómo funciona cada archivo

### `contracts/VotingDAO.sol`
El contrato inteligente escrito en Solidity. Es el núcleo del sistema — vive en la blockchain y nadie puede modificarlo una vez desplegado. Contiene:
- `constructor()` — configura nombre, fecha inicio y fecha fin al desplegarse
- `addCandidate()` — el admin registra candidatos (solo antes de que inicie)
- `vote()` — un votante emite su voto (con protección anti-doble-voto y anti-reentrancy)
- `getVotingStatus()` — retorna si está pendiente (0), activa (1) o finalizada (2)
- `getResults()` — retorna todos los candidatos con sus votos
- `getWinner()` — retorna el ganador (solo después de terminar)

---

### `scripts/reset.js`
Script de Node.js que se corre con Hardhat para preparar una nueva demostración. Hace:
1. `hardhat_reset` — borra toda la blockchain sin reiniciar el nodo
2. `evm_setNextBlockTimestamp` — sincroniza el reloj del nodo al reloj real
3. `evm_mine` — mina un bloque con ese timestamp
4. Deploy del contrato con `votingStart = ahora - 1seg` (ya activo), `votingEnd = ahora + 1 año`
5. Registra los 6 candidatos
6. Guarda la nueva dirección en `deployment.json` y `frontend/public/deployment.json`

---

### `frontend/src/hooks/useVotingDAO.js`
Hook de React que maneja toda la comunicación con el contrato. Contiene:

**`getContractAddress()`** — Función que lee la dirección del contrato en tiempo real desde `/deployment.json`. Nunca está hardcodeada.

**`connectWallet()`** — Conecta MetaMask, verifica que esté en la red correcta (Hardhat local o Sepolia), y crea el objeto `contract` con la dirección actual.

**`loadContractData()`** — Lee del contrato en paralelo: admin, nombre, estado, info del votante y resultados. Si hay error (por ejemplo el nodo fue reiniciado), limpia el estado para no mostrar datos viejos.

**`castVote(candidateId)`** — Envía la transacción de voto y espera confirmación.

**`addCandidate(name, proposal)`** — Solo disponible para el admin. Agrega un candidato antes de que inicie la votación.

**Detector de reset cada 5 segundos** — Revisa si `deployment.json` cambió de dirección. Si cambió (porque se corrió `reset.js`), reconecta automáticamente con el nuevo contrato sin recargar la página.

---

### `frontend/public/deployment.json`
Archivo JSON generado automáticamente por `reset.js`. Contiene la dirección del contrato activo y los timestamps de inicio/fin. El frontend lo lee en tiempo real para saber a qué contrato conectarse.

```json
{
  "contractAddress": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  "electionName": "Elecciones Estudiantiles - Consejo Estudiantil",
  "votingStart": 1776187768,
  "votingEnd":   1776188068,
  "deployedAt":  "2026-04-14T17:29:28.000Z"
}
```

---

### `demo.ps1`
Script de PowerShell para Windows. Mata los procesos en puertos 3000 y 8545, arranca el nodo, corre el reset y abre el frontend. Solo hay que hacer doble click.

---

### `hardhat.config.js`
Configuración del entorno de desarrollo. Define las redes disponibles (local, Sepolia) y la versión de Solidity. El nodo local solo mina bloques cuando recibe transacciones — sin minado automático por tiempo, para no generar problemas de sincronía en demos.

---

## Glosario

| Término | Significado |
|---------|------------|
| **Blockchain** | Base de datos distribuida e inmutable compartida entre miles de computadoras |
| **Smart Contract** | Programa que vive en la blockchain y se ejecuta automáticamente |
| **Wallet / Cartera** | Tu identidad digital, representada por una dirección `0x...` |
| **MetaMask** | Extensión de navegador que gestiona tu wallet de Ethereum |
| **Gas** | Costo en ETH por ejecutar operaciones en la blockchain |
| **msg.sender** | La dirección de wallet que ejecuta una función del contrato |
| **block.timestamp** | El tiempo actual según la blockchain (no el reloj de tu PC) |
| **nonce** | Contador de transacciones de una cuenta. En Hardhat, `hardhat_reset` lo pone en 0 |
| **Sepolia** | Red de prueba de Ethereum (ETH gratis, sin valor real) |
| **Hardhat Local** | Red simulada en tu PC para desarrollo y demos (Chain ID: 1337) |
| **Transacción** | Acción registrada en la blockchain (ej: emitir un voto) |
| **hardhat_reset** | Comando RPC que borra la blockchain sin reiniciar el nodo |
| **block.timestamp** | Hora del último bloque minado — el contrato la usa para saber en qué estado está |
| **ABI** | Interfaz del contrato — describe qué funciones existen y qué parámetros reciben |
