import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import VotingDAOABI from "../VotingDAO.json";

// La dirección se lee en tiempo real desde /deployment.json (lo actualiza reset.js)
async function getContractAddress() {
  try {
    const res = await fetch("/deployment.json?t=" + Date.now());
    const data = await res.json();
    return data.contractAddress;
  } catch {
    return process.env.REACT_APP_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000";
  }
}

/**
 * Hook principal para interactuar con el contrato VotingDAO
 */
export function useVotingDAO() {
  const [account, setAccount]           = useState(null);
  const [contract, setContract]         = useState(null);
  const [provider, setProvider]         = useState(null);
  const [isAdmin, setIsAdmin]           = useState(false);
  const [votingStatus, setVotingStatus] = useState(null); // 0=pending, 1=active, 2=ended
  const [candidates, setCandidates]     = useState([]);
  const [voterInfo, setVoterInfo]       = useState({ voted: false, candidateId: 0 });
  const [electionName, setElectionName] = useState("");
  const [winner, setWinner]             = useState(null);
  const [loading, setLoading]           = useState(false);
  const [txLoading, setTxLoading]       = useState(false);
  const [error, setError]               = useState(null);
  const [networkOk, setNetworkOk]       = useState(false);

  // ─── Conectar MetaMask ───────────────────────────────────────────────────

  const connectWallet = useCallback(async () => {
    setError(null);
    if (!window.ethereum) {
      setError("MetaMask no está instalado. Instálalo desde metamask.io");
      return;
    }

    try {
      setLoading(true);
      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      await web3Provider.send("eth_requestAccounts", []);

      const signer = await web3Provider.getSigner();
      const addr   = await signer.getAddress();
      let network = await web3Provider.getNetwork();

      // Verificar red (Sepolia = 11155111, Hardhat local = 1337 / 31337)
      const validChains = [11155111n, 1337n, 31337n];
      if (!validChains.includes(network.chainId)) {
        // Intentar cambiar automáticamente a Hardhat local (1337)
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x539" }], // 0x539 = 1337
          });
          network = await web3Provider.getNetwork();
        } catch (switchError) {
          setError(
            `Red incorrecta (Chain ID: ${network.chainId}). ` +
            "Conéctate a Sepolia Testnet o Hardhat local."
          );
          setNetworkOk(false);
          return;
        }
      }

      setNetworkOk(true);
      setProvider(web3Provider);
      setAccount(addr);

      const contractAddress = await getContractAddress();
      const dao = new ethers.Contract(
        contractAddress,
        VotingDAOABI.abi,
        signer
      );
      setContract(dao);
    } catch (err) {
      setError("Error al conectar: " + (err.message || err));
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Cargar datos del contrato ───────────────────────────────────────────

  const loadContractData = useCallback(async () => {
    if (!contract || !account) return;

    try {
      setLoading(true);

      // Cargar en paralelo para mayor eficiencia
      const [
        adminAddr,
        name,
        [status, totalVotes, totalCandidates],
        [voted, votedId],
        [ids, names, proposals, voteCounts],
      ] = await Promise.all([
        contract.admin(),
        contract.electionName(),
        contract.getVotingStatus(),
        contract.getVoterInfo(account),
        contract.getResults(),
      ]);

      setIsAdmin(adminAddr.toLowerCase() === account.toLowerCase());
      setElectionName(name);
      setVotingStatus(Number(status));
      setVoterInfo({ voted, candidateId: Number(votedId) });

      // Construir array de candidatos con porcentajes
      const total = voteCounts.reduce((acc, v) => acc + Number(v), 0);
      const candidateList = ids.map((id, i) => ({
        id:         Number(id),
        name:       names[i],
        proposal:   proposals[i],
        voteCount:  Number(voteCounts[i]),
        percentage: total > 0 ? Math.round((Number(voteCounts[i]) / total) * 100) : 0,
      }));

      setCandidates(candidateList.sort((a, b) => b.voteCount - a.voteCount));

      // Cargar ganador si la votación terminó
      if (Number(status) === 2 && ids.length > 0) {
        try {
          const [wId, wName, wVotes, isTie] = await contract.getWinner();
          setWinner({
            id:    Number(wId),
            name:  wName,
            votes: Number(wVotes),
            isTie,
          });
        } catch {
          // La votación terminó pero sin candidatos/votos
        }
      }
    } catch (err) {
      setVotingStatus(null);
      setVoterInfo({ voted: false, candidateId: 0 });
      setCandidates([]);
      setWinner(null);
      setError("Error cargando datos: " + (err.reason || err.message));
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  // ─── Agregar candidato ───────────────────────────────────────────────────

  const addCandidate = useCallback(
    async (name, proposal) => {
      if (!contract) return;
      setError(null);
      setTxLoading(true);

      try {
        const tx = await contract.addCandidate(name, proposal);
        await tx.wait();
        await loadContractData();
        return { success: true, hash: tx.hash };
      } catch (err) {
        const msg = err.reason || err.message || "Error desconocido";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setTxLoading(false);
      }
    },
    [contract, loadContractData]
  );

  // ─── Votar ───────────────────────────────────────────────────────────────

  const castVote = useCallback(
    async (candidateId) => {
      if (!contract) return;
      setError(null);
      setTxLoading(true);

      try {
        const tx = await contract.vote(candidateId);
        await tx.wait();
        await loadContractData();
        return { success: true, hash: tx.hash };
      } catch (err) {
        const msg = err.reason || err.message || "Error desconocido";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setTxLoading(false);
      }
    },
    [contract, loadContractData]
  );

  // ─── Efectos ─────────────────────────────────────────────────────────────

  // Cargar datos cuando el contrato esté listo
  useEffect(() => {
    if (contract && account) loadContractData();
  }, [contract, account, loadContractData]);

  // Escuchar cambios de cuenta en MetaMask
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountChange = (accounts) => {
      if (accounts.length === 0) {
        setAccount(null);
        setContract(null);
      } else {
        connectWallet();
      }
    };

    const handleChainChange = () => window.location.reload();

    window.ethereum.on("accountsChanged", handleAccountChange);
    window.ethereum.on("chainChanged", handleChainChange);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountChange);
      window.ethereum.removeListener("chainChanged", handleChainChange);
    };
  }, [connectWallet]);

  // Escuchar eventos del contrato en tiempo real
  useEffect(() => {
    if (!contract) return;

    const onVoteCast = () => loadContractData();
    const onCandidateAdded = () => loadContractData();

    contract.on("VoteCast", onVoteCast);
    contract.on("CandidateAdded", onCandidateAdded);

    return () => {
      contract.off("VoteCast", onVoteCast);
      contract.off("CandidateAdded", onCandidateAdded);
    };
  }, [contract, loadContractData]);


  // Detectar reset: si deployment.json cambia de dirección → reconectar
  useEffect(() => {
    if (!account) return;
    let known = contract?.target?.toLowerCase() || null;

    const timer = setInterval(async () => {
      try {
        const res  = await fetch("/deployment.json?t=" + Date.now());
        const data = await res.json();
        const addr = data.contractAddress?.toLowerCase();
        if (!known) { known = addr; return; }
        if (addr && addr !== known) {
          window.location.reload();
        }
      } catch { /* ignorar */ }
    }, 5_000);

    return () => clearInterval(timer);
  }, [account, contract, connectWallet]);

  return {
    // Estado de conexión
    account,
    isAdmin,
    networkOk,
    loading,
    txLoading,
    error,
    setError,
    // Datos de la elección
    electionName,
    votingStatus,
    candidates,
    voterInfo,
    winner,
    // Acciones
    connectWallet,
    addCandidate,
    castVote,
    refresh: loadContractData,
  };
}
