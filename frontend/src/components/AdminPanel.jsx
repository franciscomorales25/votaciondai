import React, { useState } from "react";

/**
 * Panel de administración para agregar candidatos y gestionar la elección
 */
export default function AdminPanel({ onAddCandidate, txLoading, candidates, votingStatus }) {
  const [name, setName]         = useState("");
  const [proposal, setProposal] = useState("");
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', msg }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !proposal.trim()) return;

    const result = await onAddCandidate(name.trim(), proposal.trim());

    if (result?.success) {
      setFeedback({
        type: "success",
        msg: `${name} registrado correctamente. Tx: ${result.hash.slice(0, 10)}...`,
      });
      setName("");
      setProposal("");
    } else {
      setFeedback({ type: "error", msg: result?.error || "Error al agregar candidato" });
    }

    setTimeout(() => setFeedback(null), 5000);
  };

  const canAdd = votingStatus === 0; // Solo antes de que inicie

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-purple-600/20 border border-purple-500/30 rounded-xl flex items-center justify-center">
          <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Panel de Administración</h2>
          <p className="text-gray-400 text-sm">Gestiona candidatos y configuración</p>
        </div>
      </div>

      {/* Aviso si la votación ya inició */}
      {!canAdd && (
        <div className="p-4 bg-yellow-900/30 border border-yellow-800/50 rounded-xl flex gap-3">
          <svg className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <p className="text-yellow-300 text-sm">
            {votingStatus === 1
              ? "La votación ya está activa. No se pueden agregar más candidatos."
              : "La votación ha finalizado. No se pueden agregar más candidatos."}
          </p>
        </div>
      )}

      {/* Formulario de nuevo candidato */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-xs font-bold">+</span>
          Agregar Candidato
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm font-medium mb-1.5">
              Nombre completo
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: María González"
              className="input-field"
              disabled={!canAdd || txLoading}
              maxLength={100}
            />
          </div>

          <div>
            <label className="block text-gray-400 text-sm font-medium mb-1.5">
              Propuesta / Lema
            </label>
            <textarea
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              placeholder="Ej: WiFi de alta velocidad y más becas estudiantiles"
              className="input-field resize-none h-24"
              disabled={!canAdd || txLoading}
              maxLength={300}
            />
            <p className="text-gray-600 text-xs mt-1 text-right">{proposal.length}/300</p>
          </div>

          {/* Feedback */}
          {feedback && (
            <div
              className={`p-3 rounded-xl text-sm flex items-start gap-2 ${
                feedback.type === "success"
                  ? "bg-green-900/40 border border-green-800 text-green-300"
                  : "bg-red-900/40 border border-red-800 text-red-300"
              }`}
            >
              <span>{feedback.type === "success" ? "✓" : "✗"}</span>
              <span>{feedback.msg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!canAdd || txLoading || !name.trim() || !proposal.trim()}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {txLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Confirmando transacción...
              </>
            ) : (
              "Registrar Candidato"
            )}
          </button>
        </form>
      </div>

      {/* Lista de candidatos registrados */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">
          Candidatos Registrados
          <span className="ml-2 badge badge-blue">{candidates.length}</span>
        </h3>

        {candidates.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-6">
            No hay candidatos registrados aún.
          </p>
        ) : (
          <div className="space-y-3">
            {candidates.map((c) => (
              <div key={c.id} className="flex items-start gap-3 p-3 bg-gray-800/50 rounded-xl border border-gray-700/50">
                <div className="w-8 h-8 bg-blue-600/20 border border-blue-500/30 rounded-lg flex items-center justify-center text-blue-400 font-bold text-sm flex-shrink-0">
                  {c.id}
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{c.name}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{c.proposal}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
