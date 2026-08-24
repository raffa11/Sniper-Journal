import React, { useState, useMemo } from 'react';
import { Trade } from '../../types/journal';
import { TrendingUp, ShieldCheck, Activity } from 'lucide-react';

interface EquityChartProps {
  trades: Trade[];
}

export const EquityChart: React.FC<EquityChartProps> = ({ trades }) => {
  const [hoveredPoint, setHoveredPoint] = useState<{
    index: number;
    trade: Trade;
    cumulativePnL: number;
    equity: number;
    x: number;
    y: number;
  } | null>(null);

  // Compute cumulative equity curve starting from an initial baseline (e.g. $10,000)
  const INITIAL_BALANCE = 10000;

  const points = useMemo(() => {
    // chronological order
    const sorted = [...trades].sort(
      (a, b) => new Date(a.Date_Time).getTime() - new Date(b.Date_Time).getTime()
    );

    let cumulative = 0;
    const list = [
      {
        index: 0,
        trade: null as any,
        cumulativePnL: 0,
        equity: INITIAL_BALANCE,
        date: sorted[0] ? sorted[0].Date_Time.split('T')[0] : 'Start',
      },
    ];

    sorted.forEach((trade, idx) => {
      cumulative += trade.Net_PnL;
      list.push({
        index: idx + 1,
        trade,
        cumulativePnL: Math.round(cumulative * 100) / 100,
        equity: Math.round((INITIAL_BALANCE + cumulative) * 100) / 100,
        date: trade.Date_Time.split('T')[0],
      });
    });

    return list;
  }, [trades]);

  if (points.length <= 1) {
    return (
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 h-72 flex flex-col items-center justify-center text-slate-400">
        <Activity className="w-8 h-8 text-slate-600 mb-2 animate-pulse" />
        <p className="text-sm">Not enough trade executions to plot cumulative equity curve.</p>
      </div>
    );
  }

  // Calculate SVG bounds
  const minEquity = Math.min(...points.map((p) => p.equity));
  const maxEquity = Math.max(...points.map((p) => p.equity));
  const paddingY = Math.max((maxEquity - minEquity) * 0.15, 200);
  const yMin = Math.floor(minEquity - paddingY);
  const yMax = Math.ceil(maxEquity + paddingY);

  const width = 800;
  const height = 240;
  const padLeft = 60;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 30;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const getX = (index: number) => padLeft + (index / (points.length - 1)) * plotWidth;
  const getY = (val: number) => padTop + (1 - (val - yMin) / (yMax - yMin || 1)) * plotHeight;

  // Generate SVG path strings
  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.equity).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${getX(points.length - 1).toFixed(1)} ${getY(yMin).toFixed(1)} L ${getX(0).toFixed(1)} ${getY(yMin).toFixed(1)} Z`;

  const totalGain = points[points.length - 1].cumulativePnL;
  const totalGainPct = ((totalGain / INITIAL_BALANCE) * 100).toFixed(1);
  const isProfitable = totalGain >= 0;

  return (
    <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
      {/* Header Info */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white tracking-wide">Cumulative Equity Curve</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              Base: ${INITIAL_BALANCE.toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Realized account growth over {trades.length} executions</p>
        </div>

        <div className="text-right">
          <span className={`font-mono text-base font-bold ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
            {isProfitable ? `+$${totalGain.toLocaleString()}` : `-$${Math.abs(totalGain).toLocaleString()}`}
            <span className="text-xs ml-1 font-semibold">({isProfitable ? `+${totalGainPct}%` : `${totalGainPct}%`})</span>
          </span>
          <span className="block text-[11px] text-slate-400">Total Net Return</span>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-56 select-none overflow-visible"
          onMouseLeave={() => setHoveredPoint(null)}
        >
          <defs>
            <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
              <stop offset="80%" stopColor="#10B981" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines & Y Axis Labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
            const val = Math.round(yMin + (yMax - yMin) * (1 - pct));
            const y = padTop + pct * plotHeight;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1E293B"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  ${val.toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Baseline initial balance line */}
          <line
            x1={padLeft}
            y1={getY(INITIAL_BALANCE)}
            x2={width - padRight}
            y2={getY(INITIAL_BALANCE)}
            stroke="#475569"
            strokeDasharray="2 2"
            strokeWidth="1"
          />

          {/* Area Fill */}
          <path d={areaD} fill="url(#equityGradient)" />

          {/* Main Equity Line */}
          <path
            d={pathD}
            fill="none"
            stroke="#10B981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Invisible hover trigger columns */}
          {points.map((p, i) => {
            const x = getX(i);
            const y = getY(p.equity);
            return (
              <g key={i}>
                <rect
                  x={x - (plotWidth / points.length) / 2}
                  y={padTop}
                  width={plotWidth / points.length}
                  height={plotHeight}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() =>
                    setHoveredPoint({
                      index: i,
                      trade: p.trade,
                      cumulativePnL: p.cumulativePnL,
                      equity: p.equity,
                      x,
                      y,
                    })
                  }
                />
                {/* Dots on active points */}
                <circle
                  cx={x}
                  cy={y}
                  r={hoveredPoint?.index === i ? 5 : 2.5}
                  fill={hoveredPoint?.index === i ? '#34D399' : '#10B981'}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* Hover Crosshair Guide */}
          {hoveredPoint && (
            <g>
              <line
                x1={hoveredPoint.x}
                y1={padTop}
                x2={hoveredPoint.x}
                y2={padTop + plotHeight}
                stroke="#34D399"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.y}
                r="6"
                fill="#34D399"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* Floating Tooltip */}
        {hoveredPoint && (
          <div
            className="absolute z-10 pointer-events-none bg-slate-900/95 border border-slate-700 rounded-xl p-2.5 shadow-2xl backdrop-blur-md text-xs"
            style={{
              left: Math.min(Math.max(hoveredPoint.x - 70, 10), width - 180),
              top: Math.max(hoveredPoint.y - 85, 0),
            }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1 mb-1.5">
              <span className="font-mono text-slate-400 text-[10px]">
                {hoveredPoint.trade ? hoveredPoint.trade.Pair : 'Start of Period'}
              </span>
              <span className="font-mono font-bold text-white">
                ${hoveredPoint.equity.toLocaleString()}
              </span>
            </div>
            {hoveredPoint.trade ? (
              <div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Trade PnL:</span>
                  <span
                    className={`font-mono font-bold ${
                      hoveredPoint.trade.Net_PnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {hoveredPoint.trade.Net_PnL >= 0 ? '+' : ''}${hoveredPoint.trade.Net_PnL.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-[10px] text-slate-400 mt-0.5">
                  <span>Cumulative:</span>
                  <span className="font-mono font-semibold text-slate-200">
                    {hoveredPoint.cumulativePnL >= 0 ? '+' : ''}${hoveredPoint.cumulativePnL.toFixed(2)}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-slate-400 text-[10px]">Initial account balance</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
