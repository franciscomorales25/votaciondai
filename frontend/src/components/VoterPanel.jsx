import React, { useState } from "react";

/**
 * Panel del votante: ver candidatos y emitir voto
 */
export default function VoterPanel({ candidates, voterInfo, votingStatus, onVote, txLoading }) {
  const [selectedId, setSelectedId]   = useState(null);
  const [confirming, setConfirming]   = useState(false);
  const [txHash, setTxHash]           = useState(null);

  const handleVote = async () => {
    if (!selectedId) return;
    const result = await onVote(selectedId);
    if (result?.success) {
      setTxHash(result.hash);
      setConfirming(false);
    }
  };

  const isActive = votingStatus === 1;
  const alreadyVoted = voterInfo.voted;

  // Estado: ya votó
  if (alreadyVoted) {
    const votedFor = candidates.find((c) => c.id === voterInfo.candidateId);
    return (
      <div className="space-y-6">
        <Header />

        {/* Confirmación de voto */}
        <div className="card border-green-800/50">
          <div className="text-center py-4">
            <div className="inline-flex w-16 h-16 bg-green-900/30 border border-green-700 rounded-full items-center justify-center mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-1">¡Voto Registrado!</h3>
            <p className="text-gray-400 text-sm mb-4">Tu voto ha sido guardado permanentemente en la blockchain.</p>

            {votedFor && (
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-900/20 border border-green-800/50 rounded-xl">
                <span className="text-green-400 text-sm font-medium">Votaste por:</span>
                <span className="text-white font-bold">{votedFor.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Aun así mostrar candidatos */}
        <CandidateList candidates={candidates} selectedId={voterInfo.candidateId} readonly />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header />

      {/* Estado de la votación */}
      {!isActive && (
        <div className="p-4 bg-yellow-900/30 border border-yellow-800/50 rounded-xl">
          <p className="text-yellow-300 text-sm font-medium">
            {votingStatus === 0
              ? "La votación aún no ha comenzado. Espera al período activo."
              : "La votación ha finalizado. Revisa los resultados."}
          </p>
        </div>
      )}

      {/* Lista de candidatos */}
      <CandidateList
        candidates={candidates}
        selectedId={selectedId}
        onSelect={isActive ? setSelectedId : null}
      />

      {/* Botón de votar */}
      {isActive && (
        <>
          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              disabled={!selectedId || txLoading}
              className="btn-primary w-full py-3.5 text-base"
            >
              Votar por {selectedId ? candidates.find((c) => c.id === selectedId)?.name : "..."}
            </button>
          ) : (
            <div className="card border-blue-800/50">
              <p className="text-white font-semibold mb-1">¿Confirmar tu voto?</p>
              <p className="text-gray-400 text-sm mb-4">
                Esta acción es <strong className="text-white">irreversible</strong>. Tu voto quedará
                registrado permanentemente en Ethereum.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirming(false)}
                  className="btn-secondary flex-1"
                  disabled={txLoading}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleVote}
                  disabled={txLoading}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  {txLoading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Procesando...
                    </>
                  ) : (
                    "Confirmar Voto"
                  )}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Hash de transacción */}
      {txHash && (
        <div className="p-3 bg-green-900/30 border border-green-800/50 rounded-xl text-sm">
          <p className="text-green-400 font-medium mb-1">Transacción confirmada</p>
          <a
            href={`https://sepolia.etherscan.io/tx/${txHash}`}
            target="_blank"
            rel="noreferrer"
            className="text-blue-400 hover:underline break-all"
          >
            {txHash}
          </a>
        </div>
      )}
    </div>
  );
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function Header() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-blue-600/20 border border-blue-500/30 rounded-xl flex items-center justify-center">
        <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
      </div>
      <div>
        <h2 className="text-xl font-bold text-white">Emite tu Voto</h2>
        <p className="text-gray-400 text-sm">Selecciona un candidato y confirma</p>
      </div>
    </div>
  );
}

function CandidateList({ candidates, selectedId, onSelect, readonly = false }) {
  if (candidates.length === 0) {
    return (
      <div className="card text-center py-10">
        <p className="text-gray-500">No hay candidatos registrados.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {candidates.map((c) => {
        const isSelected = c.id === selectedId;
        return (
          <div
            key={c.id}
            onClick={() => onSelect && onSelect(c.id)}
            className={`card transition-all duration-200 ${
              onSelect ? "cursor-pointer hover:border-blue-600/50" : ""
            } ${isSelected ? "border-blue-500 bg-blue-950/30" : ""}`}
          >
            <div className="flex items-start gap-4">
              {/* Radio / Checkmark */}
              <div
                className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                  isSelected
                    ? "border-blue-500 bg-blue-500"
                    : "border-gray-600"
                }`}
              >
                {isSelected && (
                  <div className="w-2 h-2 rounded-full bg-white" />
                )}
              </div>

              {/* Info del candidato */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-white font-semibold">{c.name}</p>
                  {isSelected && readonly && (
                    <span className="badge badge-green">Tu voto</span>
                  )}
                </div>
                <p className="text-gray-400 text-sm mt-0.5">{c.proposal}</p>
              </div>

              {/* ID */}
              <span className="text-gray-600 text-xs">#{c.id}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
