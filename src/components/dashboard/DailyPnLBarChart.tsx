import React, { useState } from 'react';
import { CalendarDayData } from '../../types/journal';
import { BarChart3 } from 'lucide-react';

interface DailyPnLBarChartProps {
  calendarData: CalendarDayData[];
}

export const DailyPnLBarChart: React.FC<DailyPnLBarChartProps> = ({ calendarData }) => {
  const [hoveredDay, setHoveredDay] = useState<CalendarDayData | null>(null);

  // Take the most recent 14-20 days
  const recentDays = calendarData.slice(-14);

  if (recentDays.length === 0) {
    return (
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 h-72 flex flex-col items-center justify-center text-slate-400">
        <BarChart3 className="w-8 h-8 text-slate-600 mb-2" />
        <p className="text-sm">No daily PnL activity recorded.</p>
      </div>
    );
  }

  // Calculate scaling
  const maxAbsPnL = Math.max(
    ...recentDays.map((d) => Math.abs(d.netPnL)),
    100
  );

  const width = 800;
  const height = 240;
  const padLeft = 50;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 35;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;
  const zeroY = padTop + plotHeight / 2;

  const barWidth = Math.min((plotWidth / recentDays.length) * 0.55, 32);
  const slotWidth = plotWidth / recentDays.length;

  return (
    <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 relative">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-sm font-bold text-white tracking-wide">Daily Net PnL Bar Distribution</span>
          <p className="text-xs text-slate-400 mt-0.5">Session-by-session profit & loss distribution</p>
        </div>

        {hoveredDay && (
          <div className="text-right">
            <span className={`font-mono text-sm font-bold ${hoveredDay.netPnL >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {hoveredDay.netPnL >= 0 ? '+' : ''}${hoveredDay.netPnL.toLocaleString()}
            </span>
            <span className="block text-[10px] text-slate-400">
              {hoveredDay.date} ({hoveredDay.tradeCount} trades, {hoveredDay.winCount}W / {hoveredDay.lossCount}L)
            </span>
          </div>
        )}
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-56 select-none"
          onMouseLeave={() => setHoveredDay(null)}
        >
          {/* Background Zero Line */}
          <line
            x1={padLeft}
            y1={zeroY}
            x2={width - padRight}
            y2={zeroY}
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Top & Bottom Limit Lines */}
          <line
            x1={padLeft}
            y1={padTop}
            x2={width - padRight}
            y2={padTop}
            stroke="#1E293B"
            strokeDasharray="4 4"
          />
          <text
            x={padLeft - 10}
            y={padTop + 4}
            fill="#64748B"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            +${Math.round(maxAbsPnL)}
          </text>

          <text
            x={padLeft - 10}
            y={zeroY + 3}
            fill="#64748B"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            $0
          </text>

          <line
            x1={padLeft}
            y1={height - padBottom}
            x2={width - padRight}
            y2={height - padBottom}
            stroke="#1E293B"
            strokeDasharray="4 4"
          />
          <text
            x={padLeft - 10}
            y={height - padBottom + 4}
            fill="#64748B"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            -${Math.round(maxAbsPnL)}
          </text>

          {/* Daily Bars */}
          {recentDays.map((day, idx) => {
            const centerX = padLeft + idx * slotWidth + slotWidth / 2;
            const isProfit = day.netPnL >= 0;
            const barHeight = (Math.abs(day.netPnL) / maxAbsPnL) * (plotHeight / 2);
            const barY = isProfit ? zeroY - barHeight : zeroY;

            const isHovered = hoveredDay?.date === day.date;

            return (
              <g
                key={day.date}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredDay(day)}
              >
                {/* Bar */}
                <rect
                  x={centerX - barWidth / 2}
                  y={barY}
                  width={barWidth}
                  height={Math.max(barHeight, 2)}
                  rx="3"
                  fill={isProfit ? (isHovered ? '#34D399' : '#10B981') : (isHovered ? '#F87171' : '#EF4444')}
                  fillOpacity={isHovered ? 1 : 0.85}
                  stroke={isProfit ? '#059669' : '#DC2626'}
                  strokeWidth="0.5"
                />

                {/* X Axis Date Label */}
                <text
                  x={centerX}
                  y={height - padBottom + 16}
                  fill={isHovered ? '#F8FAFC' : '#64748B'}
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {day.date.split('-').slice(1).join('/')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
