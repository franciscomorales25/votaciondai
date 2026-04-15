import React from "react";

/**
 * Pantalla de bienvenida y conexión de wallet
 */
export default function ConnectWallet({ onConnect, loading, error }) {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Fondo decorativo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600/20 border border-blue-500/30 rounded-2xl mb-4">
            <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">VotingDAO</h1>
          <p className="text-gray-400 text-lg">Elecciones Estudiantiles en Blockchain</p>
        </div>

        {/* Card principal */}
        <div className="card">
          <div className="space-y-4 mb-6">
            {[
              { icon: "🔒", text: "Votos inmutables en la blockchain" },
              { icon: "👁️", text: "Resultados transparentes y verificables" },
              { icon: "🗳️", text: "Un voto por wallet, sin posibilidad de fraude" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-gray-300">
                <span className="text-xl">{item.icon}</span>
                <span className="text-sm">{item.text}</span>
              </div>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-900/40 border border-red-800 rounded-xl text-red-300 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={onConnect}
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-3 text-base py-3.5"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Conectando...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 35 33" fill="none">
                  <path d="M32.956 1.337L19.78 10.93l2.437-5.717L32.956 1.337z" fill="#E17726" />
                  <path d="M2.044 1.337l13.07 9.686-2.32-5.81L2.044 1.337z" fill="#E27625" />
                  <path d="M28.12 23.534l-3.508 5.37 7.504 2.066 2.155-7.315-6.15-.121z" fill="#E27625" />
                  <path d="M1.734 23.655l2.14 7.315 7.488-2.066-3.492-5.37-6.136.121z" fill="#E27625" />
                </svg>
                Conectar MetaMask
              </>
            )}
          </button>

          <p className="text-center text-gray-500 text-xs mt-4">
            Red soportada: Sepolia Testnet
          </p>
        </div>

        <p className="text-center text-gray-600 text-xs mt-6">
          Powered by Ethereum · OpenZeppelin · Hardhat
        </p>
      </div>
    </div>
  );
}
