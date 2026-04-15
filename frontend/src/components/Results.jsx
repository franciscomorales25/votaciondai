import React from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";

// Colores para las barras del gráfico
const BAR_COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];

/**
 * Panel de resultados con gráfico de barras y tabla de posiciones
 */
export default function Results({ candidates, winner, votingStatus }) {
  const totalVotes = candidates.reduce((sum, c) => sum + c.voteCount, 0);

  // Preparar datos para recharts (ordenados por votos)
  const chartData = [...candidates]
    .sort((a, b) => b.voteCount - a.voteCount)
    .map((c, i) => ({
      name: c.name.split(" ")[0], // Solo primer nombre para el eje X
      fullName: c.name,
      votos: c.voteCount,
      porcentaje: c.percentage,
      color: BAR_COLORS[i % BAR_COLORS.length],
    }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-green-600/20 border border-green-500/30 rounded-xl flex items-center justify-center">
          <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Resultados</h2>
          <p className="text-gray-400 text-sm">
            {votingStatus === 1 ? "En tiempo real" : "Resultados finales"}
            {" · "}{totalVotes} voto{totalVotes !== 1 ? "s" : ""} emitido{totalVotes !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Ganador (solo cuando terminó) */}
      {votingStatus === 2 && winner && (
        <div className="card border-yellow-700/50 bg-yellow-950/20">
          <div className="flex items-center gap-4">
            <div className="text-4xl">🏆</div>
            <div>
              {winner.isTie ? (
                <>
                  <p className="text-yellow-400 font-bold text-lg">¡Empate!</p>
                  <p className="text-gray-300 text-sm">Múltiples candidatos con {winner.votes} votos</p>
                </>
              ) : (
                <>
                  <p className="text-yellow-400 font-semibold text-sm uppercase tracking-wider mb-0.5">
                    Ganador
                  </p>
                  <p className="text-white font-bold text-xl">{winner.name}</p>
                  <p className="text-gray-400 text-sm">
                    {winner.votes} votos ·{" "}
                    {totalVotes > 0
                      ? Math.round((winner.votes / totalVotes) * 100)
                      : 0}
                    % del total
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sin candidatos */}
      {candidates.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-gray-500">No hay candidatos ni votos todavía.</p>
        </div>
      ) : (
        <>
          {/* Gráfico de barras */}
          <div className="card">
            <h3 className="text-base font-semibold text-gray-300 mb-4">Distribución de Votos</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                  axisLine={{ stroke: "#374151" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "#111827",
                    border: "1px solid #374151",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                  formatter={(value, name, props) => [
                    `${value} votos (${props.payload.porcentaje}%)`,
                    props.payload.fullName,
                  ]}
                  labelFormatter={() => ""}
                />
                <Bar dataKey="votos" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tabla de posiciones */}
          <div className="card">
            <h3 className="text-base font-semibold text-gray-300 mb-4">Clasificación</h3>
            <div className="space-y-3">
              {chartData.map((c, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          i === 0 && !winner?.isTie
                            ? "bg-yellow-500 text-black"
                            : "bg-gray-700 text-gray-300"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="text-white text-sm font-medium">{c.fullName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 text-xs">{c.porcentaje}%</span>
                      <span className="text-white font-bold text-sm w-12 text-right">
                        {c.votos} <span className="text-gray-500 font-normal text-xs">votos</span>
                      </span>
                    </div>
                  </div>
                  {/* Barra de progreso */}
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full vote-bar"
                      style={{
                        width: `${c.porcentaje}%`,
                        backgroundColor: c.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
