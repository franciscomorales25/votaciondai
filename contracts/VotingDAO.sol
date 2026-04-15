// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title VotingDAO - Sistema de Votaciones Estudiantiles
 * @author Francisco Morales
 * @notice Contrato para gestionar elecciones estudiantiles de forma transparente y segura
 * @dev Copyright (c) 2026 Francisco Morales. Todos los derechos reservados.
 */
contract VotingDAO is ReentrancyGuard, Ownable {
    // ─── Estructuras ────────────────────────────────────────────────────────────

    /// @notice Representa a un candidato en las elecciones
    struct Candidate {
        uint256 id;          // Identificador único del candidato
        string name;         // Nombre completo del candidato
        string proposal;     // Propuesta o lema del candidato
        uint256 voteCount;   // Número de votos recibidos
        bool exists;         // Flag para verificar si el candidato existe
    }

    // ─── Variables de Estado ────────────────────────────────────────────────────

    /// @notice Administrador del contrato (puede agregar candidatos)
    address public admin;

    /// @notice Timestamp de inicio de la votación (Unix)
    uint256 public votingStart;

    /// @notice Timestamp de fin de la votación (Unix)
    uint256 public votingEnd;

    /// @notice Contador de candidatos registrados
    uint256 public candidateCount;

    /// @notice Nombre de la elección
    string public electionName;

    /// @notice Mapa de candidatos por ID
    mapping(uint256 => Candidate) public candidates;

    /// @notice Registro de quién ya votó (address => hasVoted)
    mapping(address => bool) public hasVoted;

    /// @notice Registro del voto de cada address (address => candidateId)
    mapping(address => uint256) public voterChoice;

    // ─── Eventos ────────────────────────────────────────────────────────────────

    /// @notice Emitido cuando se agrega un nuevo candidato
    event CandidateAdded(
        uint256 indexed candidateId,
        string name,
        string proposal
    );

    /// @notice Emitido cuando un votante emite su voto
    event VoteCast(
        address indexed voter,
        uint256 indexed candidateId,
        uint256 timestamp
    );

    /// @notice Emitido cuando se actualiza el período de votación
    event VotingPeriodSet(uint256 start, uint256 end);

    // ─── Modificadores ──────────────────────────────────────────────────────────

    /// @notice Solo el administrador puede ejecutar la función
    modifier onlyAdmin() {
        require(msg.sender == admin, "VotingDAO: Solo el administrador puede realizar esta accion");
        _;
    }

    /// @notice Solo se puede ejecutar durante el período de votación activo
    modifier votingActive() {
        require(block.timestamp >= votingStart, "VotingDAO: La votacion aun no ha comenzado");
        require(block.timestamp <= votingEnd, "VotingDAO: La votacion ha finalizado");
        _;
    }

    /// @notice Solo se puede ejecutar cuando la votación ha terminado
    modifier votingEnded() {
        require(block.timestamp > votingEnd, "VotingDAO: La votacion aun no ha finalizado");
        _;
    }

    // ─── Constructor ────────────────────────────────────────────────────────────

    /**
     * @notice Inicializa el contrato de votación
     * @param _electionName Nombre de la elección estudiantil
     * @param _votingStart Timestamp de inicio (Unix seconds)
     * @param _votingEnd Timestamp de fin (Unix seconds)
     */
    constructor(
        string memory _electionName,
        uint256 _votingStart,
        uint256 _votingEnd
    ) Ownable(msg.sender) {
        require(bytes(_electionName).length > 0, "VotingDAO: El nombre no puede estar vacio");
        require(_votingStart >= block.timestamp, "VotingDAO: El inicio debe ser en el futuro");
        require(_votingEnd > _votingStart, "VotingDAO: El fin debe ser posterior al inicio");

        admin = msg.sender;
        electionName = _electionName;
        votingStart = _votingStart;
        votingEnd = _votingEnd;

        emit VotingPeriodSet(_votingStart, _votingEnd);
    }

    // ─── Funciones de Administración ────────────────────────────────────────────

    /**
     * @notice Agrega un nuevo candidato a la elección
     * @param _name Nombre del candidato
     * @param _proposal Propuesta del candidato
     */
    function addCandidate(
        string memory _name,
        string memory _proposal
    ) external onlyAdmin {
        require(bytes(_name).length > 0, "VotingDAO: El nombre del candidato no puede estar vacio");
        require(block.timestamp < votingStart, "VotingDAO: No se pueden agregar candidatos una vez iniciada la votacion");

        candidateCount++;
        candidates[candidateCount] = Candidate({
            id: candidateCount,
            name: _name,
            proposal: _proposal,
            voteCount: 0,
            exists: true
        });

        emit CandidateAdded(candidateCount, _name, _proposal);
    }

    /**
     * @notice Actualiza el período de votación (solo antes de iniciar)
     * @param _newStart Nuevo timestamp de inicio
     * @param _newEnd Nuevo timestamp de fin
     */
    function updateVotingPeriod(
        uint256 _newStart,
        uint256 _newEnd
    ) external onlyAdmin {
        require(block.timestamp < votingStart, "VotingDAO: No se puede modificar una votacion en curso");
        require(_newStart >= block.timestamp, "VotingDAO: El inicio debe ser en el futuro");
        require(_newEnd > _newStart, "VotingDAO: El fin debe ser posterior al inicio");

        votingStart = _newStart;
        votingEnd = _newEnd;

        emit VotingPeriodSet(_newStart, _newEnd);
    }

    // ─── Funciones de Votación ──────────────────────────────────────────────────

    /**
     * @notice Emite un voto por un candidato
     * @param _candidateId ID del candidato a votar
     * @dev Protegido contra reentrancy. Cada address solo puede votar una vez.
     */
    function vote(uint256 _candidateId) external nonReentrant votingActive {
        require(!hasVoted[msg.sender], "VotingDAO: Ya has emitido tu voto");
        require(candidates[_candidateId].exists, "VotingDAO: El candidato no existe");
        require(_candidateId > 0 && _candidateId <= candidateCount, "VotingDAO: ID de candidato invalido");

        // Registrar el voto (checks-effects-interactions pattern)
        hasVoted[msg.sender] = true;
        voterChoice[msg.sender] = _candidateId;
        candidates[_candidateId].voteCount++;

        emit VoteCast(msg.sender, _candidateId, block.timestamp);
    }

    // ─── Funciones de Consulta ──────────────────────────────────────────────────

    /**
     * @notice Obtiene los resultados completos de la votación
     * @return ids Array de IDs de candidatos
     * @return names Array de nombres
     * @return proposals Array de propuestas
     * @return voteCounts Array de votos por candidato
     */
    function getResults()
        external
        view
        returns (
            uint256[] memory ids,
            string[] memory names,
            string[] memory proposals,
            uint256[] memory voteCounts
        )
    {
        ids = new uint256[](candidateCount);
        names = new string[](candidateCount);
        proposals = new string[](candidateCount);
        voteCounts = new uint256[](candidateCount);

        for (uint256 i = 1; i <= candidateCount; i++) {
            ids[i - 1] = candidates[i].id;
            names[i - 1] = candidates[i].name;
            proposals[i - 1] = candidates[i].proposal;
            voteCounts[i - 1] = candidates[i].voteCount;
        }
    }

    /**
     * @notice Obtiene el candidato ganador (después de que termine la votación)
     * @return winnerId ID del ganador
     * @return winnerName Nombre del ganador
     * @return winnerVotes Votos del ganador
     * @return isTie Si hubo empate
     */
    function getWinner()
        external
        view
        votingEnded
        returns (
            uint256 winnerId,
            string memory winnerName,
            uint256 winnerVotes,
            bool isTie
        )
    {
        require(candidateCount > 0, "VotingDAO: No hay candidatos registrados");

        uint256 maxVotes = 0;
        uint256 tieCount = 0;

        // Encontrar el máximo de votos
        for (uint256 i = 1; i <= candidateCount; i++) {
            if (candidates[i].voteCount > maxVotes) {
                maxVotes = candidates[i].voteCount;
                winnerId = i;
            }
        }

        // Verificar si hay empate
        for (uint256 i = 1; i <= candidateCount; i++) {
            if (candidates[i].voteCount == maxVotes) {
                tieCount++;
            }
        }

        winnerName = candidates[winnerId].name;
        winnerVotes = maxVotes;
        isTie = tieCount > 1;
    }

    /**
     * @notice Retorna información del estado actual de la votación
     * @return status 0=pendiente, 1=activa, 2=finalizada
     * @return totalVotes Total de votos emitidos
     * @return totalCandidates Total de candidatos
     */
    function getVotingStatus()
        external
        view
        returns (
            uint8 status,
            uint256 totalVotes,
            uint256 totalCandidates
        )
    {
        if (block.timestamp < votingStart) {
            status = 0; // Pendiente
        } else if (block.timestamp <= votingEnd) {
            status = 1; // Activa
        } else {
            status = 2; // Finalizada
        }

        totalCandidates = candidateCount;

        for (uint256 i = 1; i <= candidateCount; i++) {
            totalVotes += candidates[i].voteCount;
        }
    }

    /**
     * @notice Verifica si una address ya votó y por quién
     * @param _voter Address del votante
     * @return voted Si ya votó
     * @return candidateId ID del candidato por quien votó (0 si no votó)
     */
    function getVoterInfo(address _voter)
        external
        view
        returns (bool voted, uint256 candidateId)
    {
        voted = hasVoted[_voter];
        candidateId = voterChoice[_voter];
    }
}
