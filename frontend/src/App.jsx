import React, { useState } from "react";
import { useVotingDAO } from "./hooks/useVotingDAO";
import ConnectWallet from "./components/ConnectWallet";
import AdminPanel   from "./components/AdminPanel";
import VoterPanel   from "./components/VoterPanel";
import Results      from "./components/Results";

// Etiquetas del estado de la votación
const STATUS_LABELS = {
  0: { text: "Pendiente",  class: "badge-yellow" },
  1: { text: "Activa",     class: "badge-green"  },
  2: { text: "Finalizada", class: "badge-gray"   },
};

const TABS = ["votar", "resultados", "admin"];

export default function App() {
  const [activeTab, setActiveTab] = useState("votar");

  const {
    account, isAdmin, loading, txLoading, error, setError,
    electionName, votingStatus, candidates, voterInfo, winner,
    connectWallet, addCandidate, castVote, refresh,
  } = useVotingDAO();

  // ── Sin wallet conectada ──────────────────────────────────────────────────
  if (!account) {
    return (
      <ConnectWallet onConnect={connectWallet} loading={loading} error={error} />
    );
  }

  const statusInfo = STATUS_LABELS[votingStatus] ?? STATUS_LABELS[0];
  const totalVotes = candidates.reduce((sum, c) => sum + c.voteCount, 0);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-gray-950/90 backdrop-blur border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
            </div>
            <span className="text-white font-bold hidden sm:block">VotingDAO</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Estado de la votación */}
            {votingStatus !== null && (
              <span className={`badge ${statusInfo.class}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  votingStatus === 1 ? "bg-green-400 animate-pulse" : "bg-current"
                }`} />
                {statusInfo.text}
              </span>
            )}

            {/* Wallet */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-xl">
              <div className="w-2 h-2 bg-green-400 rounded-full" />
              <span className="text-gray-300 text-xs font-mono">
                {account.slice(0, 6)}…{account.slice(-4)}
              </span>
              {isAdmin && <span className="badge badge-blue text-xs">Admin</span>}
            </div>
          </div>
        </div>
      </nav>

      {/* ── Contenido principal ──────────────────────────────────────────────── */}
      <main className="max-w-4xl mx-auto px-4 py-8">

        {/* Nombre de la elección + stats */}
        {electionName && (
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">{electionName}</h1>
            <div className="flex flex-wrap gap-4 text-sm text-gray-400">
              <span>{candidates.length} candidato{candidates.length !== 1 ? "s" : ""}</span>
              <span>·</span>
              <span>{totalVotes} voto{totalVotes !== 1 ? "s" : ""} emitido{totalVotes !== 1 ? "s" : ""}</span>
              {voterInfo.voted && (
                <>
                  <span>·</span>
                  <span className="text-green-400">Ya votaste</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Error global */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/40 border border-red-800 rounded-xl flex items-start justify-between gap-3">
            <div className="flex gap-2 text-red-300 text-sm">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 flex-shrink-0">
              ✕
            </button>
          </div>
        )}

        {/* Loading inicial */}
        {loading && !electionName && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <svg className="animate-spin w-10 h-10 text-blue-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-gray-400">Cargando contrato...</p>
            </div>
          </div>
        )}

        {/* Tabs + contenido */}
        {electionName && (
          <div>
            {/* Pestañas */}
            <div className="flex gap-1 p-1 bg-gray-900 border border-gray-800 rounded-xl mb-6 w-fit">
              {TABS.filter((tab) => tab !== "admin" || isAdmin).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                    activeTab === tab
                      ? "bg-blue-600 text-white shadow"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {tab === "votar" ? "Votar" : tab === "resultados" ? "Resultados" : "Admin"}
                </button>
              ))}

              {/* Botón refresh */}
              <button
                onClick={refresh}
                disabled={loading}
                className="px-3 py-2 text-gray-500 hover:text-gray-300 transition-colors"
                title="Actualizar datos"
              >
                <svg
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>

            {/* Panel activo */}
            {activeTab === "votar" && (
              <VoterPanel
                candidates={candidates}
                voterInfo={voterInfo}
                votingStatus={votingStatus}
                onVote={castVote}
                txLoading={txLoading}
              />
            )}

            {activeTab === "resultados" && (
              <Results
                candidates={candidates}
                winner={winner}
                votingStatus={votingStatus}
              />
            )}

            {activeTab === "admin" && isAdmin && (
              <AdminPanel
                candidates={candidates}
                votingStatus={votingStatus}
                onAddCandidate={addCandidate}
                txLoading={txLoading}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-gray-700 text-xs">
        VotingDAO · Sepolia Testnet · Smart Contract verificado en Etherscan
      </footer>
    </div>
  );
}
