const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("VotingDAO", function () {
  let votingDAO;
  let owner, admin, voter1, voter2, voter3;

  // Constantes de tiempo
  const ONE_HOUR = 3600;
  const ONE_DAY = 86400;

  // Helper para desplegar el contrato
  async function deployVotingDAO(startOffset = ONE_HOUR, duration = ONE_DAY) {
    const now = await time.latest();
    const start = now + startOffset;
    const end = start + duration;

    const VotingDAO = await ethers.getContractFactory("VotingDAO");
    const contract = await VotingDAO.deploy(
      "Elecciones Estudiantiles 2024",
      start,
      end
    );

    return { contract, start, end };
  }

  beforeEach(async function () {
    [owner, voter1, voter2, voter3] = await ethers.getSigners();
    admin = owner; // El owner es el admin inicial

    const { contract, start, end } = await deployVotingDAO();
    votingDAO = contract;
    this.start = start;
    this.end = end;
  });

  // ─── Pruebas de Despliegue ────────────────────────────────────────────────

  describe("Despliegue", function () {
    it("Debe asignar el admin correcto", async function () {
      expect(await votingDAO.admin()).to.equal(owner.address);
    });

    it("Debe registrar el nombre de la elección", async function () {
      expect(await votingDAO.electionName()).to.equal(
        "Elecciones Estudiantiles 2024"
      );
    });

    it("Debe establecer el período de votación correctamente", async function () {
      expect(await votingDAO.votingStart()).to.equal(this.start);
      expect(await votingDAO.votingEnd()).to.equal(this.end);
    });

    it("Debe fallar si el nombre está vacío", async function () {
      const now = await time.latest();
      const VotingDAO = await ethers.getContractFactory("VotingDAO");
      await expect(
        VotingDAO.deploy("", now + ONE_HOUR, now + ONE_DAY)
      ).to.be.revertedWith("VotingDAO: El nombre no puede estar vacio");
    });

    it("Debe fallar si el inicio está en el pasado", async function () {
      const now = await time.latest();
      const VotingDAO = await ethers.getContractFactory("VotingDAO");
      await expect(
        VotingDAO.deploy("Test", now - 1, now + ONE_DAY)
      ).to.be.revertedWith("VotingDAO: El inicio debe ser en el futuro");
    });

    it("Debe fallar si el fin es antes del inicio", async function () {
      const now = await time.latest();
      const VotingDAO = await ethers.getContractFactory("VotingDAO");
      await expect(
        VotingDAO.deploy("Test", now + ONE_DAY, now + ONE_HOUR)
      ).to.be.revertedWith("VotingDAO: El fin debe ser posterior al inicio");
    });
  });

  // ─── Pruebas de Candidatos ────────────────────────────────────────────────

  describe("Agregar Candidatos", function () {
    it("El admin puede agregar candidatos antes del inicio", async function () {
      await expect(
        votingDAO.addCandidate("Ana García", "Más becas para todos")
      )
        .to.emit(votingDAO, "CandidateAdded")
        .withArgs(1, "Ana García", "Más becas para todos");

      expect(await votingDAO.candidateCount()).to.equal(1);
    });

    it("Los candidatos se registran correctamente", async function () {
      await votingDAO.addCandidate("Carlos López", "Cafetería mejorada");

      const candidate = await votingDAO.candidates(1);
      expect(candidate.id).to.equal(1);
      expect(candidate.name).to.equal("Carlos López");
      expect(candidate.proposal).to.equal("Cafetería mejorada");
      expect(candidate.voteCount).to.equal(0);
      expect(candidate.exists).to.be.true;
    });

    it("Solo el admin puede agregar candidatos", async function () {
      await expect(
        votingDAO.connect(voter1).addCandidate("Fake", "Proposal")
      ).to.be.revertedWith(
        "VotingDAO: Solo el administrador puede realizar esta accion"
      );
    });

    it("No se pueden agregar candidatos con nombre vacío", async function () {
      await expect(
        votingDAO.addCandidate("", "Propuesta")
      ).to.be.revertedWith(
        "VotingDAO: El nombre del candidato no puede estar vacio"
      );
    });

    it("No se pueden agregar candidatos una vez iniciada la votación", async function () {
      // Avanzar el tiempo al inicio de la votación
      await time.increaseTo(this.start + 1);

      await expect(
        votingDAO.addCandidate("Nuevo", "Propuesta")
      ).to.be.revertedWith(
        "VotingDAO: No se pueden agregar candidatos una vez iniciada la votacion"
      );
    });

    it("Puede agregar múltiples candidatos", async function () {
      await votingDAO.addCandidate("Candidato 1", "Propuesta 1");
      await votingDAO.addCandidate("Candidato 2", "Propuesta 2");
      await votingDAO.addCandidate("Candidato 3", "Propuesta 3");

      expect(await votingDAO.candidateCount()).to.equal(3);
    });
  });

  // ─── Pruebas de Votación ──────────────────────────────────────────────────

  describe("Votación", function () {
    beforeEach(async function () {
      // Agregar candidatos antes del inicio
      await votingDAO.addCandidate("María Rodríguez", "WiFi en todo el campus");
      await votingDAO.addCandidate("Juan Pérez", "Más espacios de estudio");

      // Avanzar al período de votación
      await time.increaseTo(this.start + 1);
    });

    it("Un votante puede emitir su voto", async function () {
      await expect(votingDAO.connect(voter1).vote(1))
        .to.emit(votingDAO, "VoteCast")
        .withArgs(voter1.address, 1, anyValue);
    });

    it("El voto incrementa el contador del candidato", async function () {
      await votingDAO.connect(voter1).vote(1);
      await votingDAO.connect(voter2).vote(1);
      await votingDAO.connect(voter3).vote(2);

      const candidato1 = await votingDAO.candidates(1);
      const candidato2 = await votingDAO.candidates(2);

      expect(candidato1.voteCount).to.equal(2);
      expect(candidato2.voteCount).to.equal(1);
    });

    it("No se puede votar dos veces", async function () {
      await votingDAO.connect(voter1).vote(1);

      await expect(
        votingDAO.connect(voter1).vote(2)
      ).to.be.revertedWith("VotingDAO: Ya has emitido tu voto");
    });

    it("No se puede votar por un candidato inexistente", async function () {
      await expect(
        votingDAO.connect(voter1).vote(99)
      ).to.be.revertedWith("VotingDAO: El candidato no existe");
    });

    it("No se puede votar con ID 0", async function () {
      await expect(
        votingDAO.connect(voter1).vote(0)
      ).to.be.revertedWith("VotingDAO: El candidato no existe");
    });

    it("No se puede votar antes del inicio", async function () {
      const { contract } = await deployVotingDAO(ONE_DAY * 2, ONE_DAY);
      await contract.addCandidate("Test", "Propuesta");

      await expect(
        contract.connect(voter1).vote(1)
      ).to.be.revertedWith("VotingDAO: La votacion aun no ha comenzado");
    });

    it("No se puede votar después del cierre", async function () {
      await time.increaseTo(this.end + 1);

      await expect(
        votingDAO.connect(voter1).vote(1)
      ).to.be.revertedWith("VotingDAO: La votacion ha finalizado");
    });

    it("getVoterInfo retorna información correcta", async function () {
      await votingDAO.connect(voter1).vote(2);

      const [voted, candidateId] = await votingDAO.getVoterInfo(voter1.address);
      expect(voted).to.be.true;
      expect(candidateId).to.equal(2);
    });

    it("getVoterInfo retorna false para quien no votó", async function () {
      const [voted, candidateId] = await votingDAO.getVoterInfo(voter2.address);
      expect(voted).to.be.false;
      expect(candidateId).to.equal(0);
    });
  });

  // ─── Pruebas de Resultados ────────────────────────────────────────────────

  describe("Resultados", function () {
    beforeEach(async function () {
      await votingDAO.addCandidate("Ana García", "Propuesta A");
      await votingDAO.addCandidate("Luis Martínez", "Propuesta B");
      await votingDAO.addCandidate("Sofia Chen", "Propuesta C");

      await time.increaseTo(this.start + 1);

      // 3 votos para Ana, 1 para Luis, 0 para Sofia
      await votingDAO.connect(voter1).vote(1);
      await votingDAO.connect(voter2).vote(1);
      await votingDAO.connect(voter3).vote(2);
      await votingDAO.connect(owner).vote(1);
    });

    it("getResults retorna todos los candidatos con sus votos", async function () {
      const [ids, names, proposals, voteCounts] =
        await votingDAO.getResults();

      expect(ids.length).to.equal(3);
      expect(names[0]).to.equal("Ana García");
      expect(voteCounts[0]).to.equal(3);
      expect(voteCounts[1]).to.equal(1);
      expect(voteCounts[2]).to.equal(0);
    });

    it("getWinner retorna al candidato con más votos (post-votación)", async function () {
      await time.increaseTo(this.end + 1);

      const [winnerId, winnerName, winnerVotes, isTie] =
        await votingDAO.getWinner();

      expect(winnerId).to.equal(1);
      expect(winnerName).to.equal("Ana García");
      expect(winnerVotes).to.equal(3);
      expect(isTie).to.be.false;
    });

    it("getWinner no se puede llamar antes del fin", async function () {
      await expect(votingDAO.getWinner()).to.be.revertedWith(
        "VotingDAO: La votacion aun no ha finalizado"
      );
    });

    it("Detecta empate correctamente", async function () {
      // Nuevo deploy con empate
      const now = await time.latest();
      const VotingDAO = await ethers.getContractFactory("VotingDAO");
      const tieDAO = await VotingDAO.deploy(
        "Test Empate",
        now + 10,
        now + ONE_DAY
      );

      await tieDAO.addCandidate("Candidato A", "Prop A");
      await tieDAO.addCandidate("Candidato B", "Prop B");

      await time.increase(15);

      const [s1, s2, s3, s4] = await ethers.getSigners();
      await tieDAO.connect(s1).vote(1);
      await tieDAO.connect(s2).vote(2);

      await time.increase(ONE_DAY + 1);

      const [, , , isTie] = await tieDAO.getWinner();
      expect(isTie).to.be.true;
    });
  });

  // ─── Pruebas de Estado ────────────────────────────────────────────────────

  describe("Estado de la Votación", function () {
    it("Estado 0 (pendiente) antes del inicio", async function () {
      const [status] = await votingDAO.getVotingStatus();
      expect(status).to.equal(0);
    });

    it("Estado 1 (activa) durante la votación", async function () {
      await time.increaseTo(this.start + 1);
      const [status] = await votingDAO.getVotingStatus();
      expect(status).to.equal(1);
    });

    it("Estado 2 (finalizada) después del cierre", async function () {
      await time.increaseTo(this.end + 1);
      const [status] = await votingDAO.getVotingStatus();
      expect(status).to.equal(2);
    });

    it("Conteo total de votos correcto", async function () {
      await votingDAO.addCandidate("Test", "Prop");
      await time.increaseTo(this.start + 1);

      await votingDAO.connect(voter1).vote(1);
      await votingDAO.connect(voter2).vote(1);

      const [, totalVotes] = await votingDAO.getVotingStatus();
      expect(totalVotes).to.equal(2);
    });
  });

  // ─── Pruebas de Seguridad ────────────────────────────────────────────────

  describe("Seguridad", function () {
    it("Solo el admin puede actualizar el período", async function () {
      const now = await time.latest();
      await expect(
        votingDAO
          .connect(voter1)
          .updateVotingPeriod(now + ONE_HOUR * 2, now + ONE_DAY * 2)
      ).to.be.revertedWith(
        "VotingDAO: Solo el administrador puede realizar esta accion"
      );
    });

    it("No se puede actualizar el período en curso", async function () {
      await time.increaseTo(this.start + 1);
      const now = await time.latest();

      await expect(
        votingDAO.updateVotingPeriod(now + ONE_HOUR, now + ONE_DAY)
      ).to.be.revertedWith(
        "VotingDAO: No se puede modificar una votacion en curso"
      );
    });

    it("No se puede votar sin candidatos registrados", async function () {
      // El contrato tiene 0 candidatos, cualquier voto debe fallar
      await time.increaseTo(this.start + 1);
      await expect(
        votingDAO.connect(voter1).vote(1)
      ).to.be.revertedWith("VotingDAO: El candidato no existe");
    });
  });
});
