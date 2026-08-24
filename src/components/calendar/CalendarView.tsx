import React, { useState, useMemo } from 'react';
import { CalendarDayData, Trade } from '../../types/journal';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  TrendingUp, 
  TrendingDown,
  Flame,
  Plus,
  Coins
} from 'lucide-react';
import { DayDetailsModal } from './DayDetailsModal';

interface CalendarViewProps {
  calendarData: CalendarDayData[];
  trades: Trade[];
  onOpenTradeModal: (trade?: Trade) => void;
  onLogTradeWithDate: (dateStr: string) => void;
  onDeleteTrade?: (tradeId: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  calendarData,
  trades,
  onOpenTradeModal,
  onLogTradeWithDate,
  onDeleteTrade,
}) => {
  // Current view date (defaults to month of most recent trade or current month)
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    // If trades exist, default to the month of the most recent trade
    if (trades.length > 0 && trades[0].Date_Time) {
      const latest = trades[0].Date_Time.split('T')[0];
      const parsed = new Date(latest);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });

  const [selectedDay, setSelectedDay] = useState<CalendarDayData | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Month navigation handlers
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const setToday = () => {
    setCurrentDate(new Date());
  };

  // Month format string
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  // Map calendarData by date string for O(1) lookup
  const dataByDate = useMemo(() => {
    const map = new Map<string, CalendarDayData>();
    calendarData.forEach((d) => map.set(d.date, d));
    return map;
  }, [calendarData]);

  // Calendar Grid Calculation
  const calendarGrid = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sun, 1 = Mon, ...
    const totalDaysInMonth = lastDayOfMonth.getDate();

    const days = [];

    // Previous month padding days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const prevDate = new Date(year, month - 1, d);
      const dateStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateStr,
        isCurrentMonth: false,
        data: dataByDate.get(dateStr) || null,
      });
    }

    // Current month days
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const curDate = new Date(year, month, d);
      const dateStr = `${curDate.getFullYear()}-${String(curDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateStr,
        isCurrentMonth: true,
        data: dataByDate.get(dateStr) || null,
      });
    }

    // Next month padding days to fill 35 or 42 grid slots
    const totalSlots = Math.ceil(days.length / 7) * 7;
    const remainingSlots = totalSlots - days.length;
    for (let d = 1; d <= remainingSlots; d++) {
      const nextDate = new Date(year, month + 1, d);
      const dateStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateStr,
        isCurrentMonth: false,
        data: dataByDate.get(dateStr) || null,
      });
    }

    return days;
  }, [year, month, dataByDate]);

  // Group days into weeks and calculate weekly accumulated profit & metrics
  const weeks = useMemo(() => {
    const result = [];
    let runningAccumPnL = 0;

    for (let i = 0; i < calendarGrid.length; i += 7) {
      const weekDays = calendarGrid.slice(i, i + 7);

      let weekPnL = 0;
      let weekTrades = 0;
      let weekWins = 0;
      let weekLosses = 0;
      let hasTradingDays = false;

      weekDays.forEach((cell) => {
        if (cell.data) {
          weekPnL += cell.data.netPnL;
          weekTrades += cell.data.tradeCount;
          weekWins += cell.data.winCount;
          weekLosses += cell.data.lossCount;
          hasTradingDays = true;
        }
      });

      runningAccumPnL += weekPnL;
      const weekWinRate = weekTrades > 0 ? Math.round((weekWins / weekTrades) * 100) : 0;

      result.push({
        weekIndex: Math.floor(i / 7) + 1,
        days: weekDays,
        weekPnL: Math.round(weekPnL * 100) / 100,
        weekTrades,
        weekWins,
        weekLosses,
        weekWinRate,
        runningAccumPnL: Math.round(runningAccumPnL * 100) / 100,
        hasTradingDays,
      });
    }

    return result;
  }, [calendarGrid]);

  // Calculate monthly stats
  const monthlyStats = useMemo(() => {
    let totalPnL = 0;
    let totalTrades = 0;
    let winDays = 0;
    let lossDays = 0;
    let totalWins = 0;
    let totalLosses = 0;

    calendarGrid
      .filter((cell) => cell.isCurrentMonth && cell.data)
      .forEach((cell) => {
        const d = cell.data!;
        totalPnL += d.netPnL;
        totalTrades += d.tradeCount;
        totalWins += d.winCount;
        totalLosses += d.lossCount;

        if (d.netPnL > 0.001) winDays++;
        else if (d.netPnL < -0.001) lossDays++;
      });

    const winRate = totalTrades > 0 ? Math.round((totalWins / totalTrades) * 100) : 0;
    const dayWinRate = (winDays + lossDays) > 0 ? Math.round((winDays / (winDays + lossDays)) * 100) : 0;

    return {
      totalPnL: Math.round(totalPnL * 100) / 100,
      totalTrades,
      winDays,
      lossDays,
      winRate,
      dayWinRate,
    };
  }, [calendarGrid]);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div id="calendar-heatmap-view" className="space-y-6">
      {/* Month Navigation & Summary Header */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Month Selector */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white tracking-tight">
                {monthName} {year}
              </h2>
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
                <button
                  id="btn-prev-month"
                  onClick={prevMonth}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  id="btn-next-month"
                  onClick={nextMonth}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Performance heatmap mapped by execution sessions</p>
          </div>
        </div>

        {/* Monthly Performance Tickers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold block uppercase">Month P&L</span>
            <span
              className={`font-mono font-bold text-base ${
                monthlyStats.totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {monthlyStats.totalPnL >= 0 ? '+' : ''}${monthlyStats.totalPnL.toLocaleString()}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold block uppercase">Total Executions</span>
            <span className="font-mono font-bold text-base text-white">
              {monthlyStats.totalTrades}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold block uppercase">Profitable Days</span>
            <span className="font-mono font-bold text-base text-emerald-400">
              {monthlyStats.winDays} <span className="text-slate-400 text-xs font-normal">/ {monthlyStats.lossDays}L</span>
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold block uppercase">Trade Win Rate</span>
            <span className="font-mono font-bold text-base text-teal-300">
              {monthlyStats.winRate}%
            </span>
          </div>
        </div>
      </div>

      {/* Heatmap Legend & Weekly Accumulation Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-slate-400 px-1 gap-2">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-300">Heatmap Scale:</span>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-red-950/80 border border-red-500/40"></span>
            <span>Loss Day</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-900 border border-slate-800"></span>
            <span>No Trades</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-950/80 border border-emerald-500/40"></span>
            <span>Profit Day</span>
          </div>
        </div>
        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>Right column accumulates weekly profit & running monthly total</span>
        </div>
      </div>

      {/* Calendar Matrix Grid with Weekly Accumulation on the Right */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <div className="min-w-[860px]">
            {/* Days of Week Header + Weekly Accumulation Header */}
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))_minmax(180px,1.3fr)] border-b border-slate-800 bg-slate-950/80 text-center text-xs font-bold text-slate-400 uppercase py-3 divide-x divide-slate-800/80">
              {daysOfWeek.map((day) => (
                <div key={day} className="tracking-wider">{day}</div>
              ))}
              <div className="text-center px-3 text-emerald-400 flex items-center justify-center gap-1.5 font-bold tracking-wider">
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span>Weekly Accumulation</span>
              </div>
            </div>

            {/* Week Rows */}
            <div className="divide-y divide-slate-800/80">
              {weeks.map((week) => (
                <div
                  key={week.weekIndex}
                  className="grid grid-cols-[repeat(7,minmax(0,1fr))_minmax(180px,1.3fr)] divide-x divide-slate-800/80"
                >
                  {/* 7 Days in Week */}
                  {week.days.map((cell, dayIdx) => {
                    const hasData = !!cell.data;
                    const isProfit = cell.data ? cell.data.netPnL > 0.001 : false;
                    const isLoss = cell.data ? cell.data.netPnL < -0.001 : false;

                    // Compute background shade
                    let bgClass = 'bg-slate-900/30';
                    let borderClass = 'hover:border-slate-600';
                    if (cell.isCurrentMonth && hasData) {
                      if (isProfit) {
                        bgClass = 'bg-emerald-950/30 hover:bg-emerald-900/40';
                      } else if (isLoss) {
                        bgClass = 'bg-red-950/30 hover:bg-red-900/40';
                      } else {
                        bgClass = 'bg-slate-900/80 hover:bg-slate-800/80';
                      }
                    } else if (!cell.isCurrentMonth) {
                      bgClass = 'bg-slate-950/60 opacity-40';
                    }

                    return (
                      <div
                        key={cell.dateStr + dayIdx}
                        onClick={() => {
                          if (cell.data) {
                            setSelectedDay(cell.data);
                          } else {
                            onLogTradeWithDate(cell.dateStr);
                          }
                        }}
                        className={`min-h-[110px] p-2.5 flex flex-col justify-between transition-all cursor-pointer relative group ${bgClass} ${borderClass}`}
                      >
                        {/* Top: Day Number & Trade Count Badge */}
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-mono text-xs font-bold rounded-md px-1.5 py-0.5 ${
                              cell.isCurrentMonth
                                ? 'text-slate-200 bg-slate-800/60'
                                : 'text-slate-500'
                            }`}
                          >
                            {cell.dayNumber}
                          </span>

                          {cell.data && cell.data.tradeCount > 0 && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700">
                              {cell.data.tradeCount} {cell.data.tradeCount === 1 ? 'trade' : 'trades'}
                            </span>
                          )}
                        </div>

                        {/* Center / Bottom: Net PnL & Win/Loss Ratio */}
                        {cell.data ? (
                          <div className="mt-2">
                            <div
                              className={`font-mono font-extrabold text-sm sm:text-base leading-tight ${
                                isProfit ? 'text-emerald-400' : isLoss ? 'text-red-400' : 'text-slate-300'
                              }`}
                            >
                              {cell.data.netPnL >= 0 ? '+' : ''}${cell.data.netPnL.toLocaleString()}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-1 font-mono">
                              <span className="text-emerald-400 font-semibold">{cell.data.winCount}W</span>
                              <span>-</span>
                              <span className="text-red-400 font-semibold">{cell.data.lossCount}L</span>
                            </div>
                          </div>
                        ) : (
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center py-2">
                            <span className="text-[10px] text-emerald-400/80 font-medium flex items-center gap-1">
                              <Plus className="w-3 h-3" /> Log
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* 8th Column: Weekly Profit & Loss Accumulation Tile */}
                  <div
                    className={`min-h-[110px] p-3 flex flex-col justify-between transition-colors border-l-2 ${
                      week.hasTradingDays
                        ? week.weekPnL > 0
                          ? 'bg-emerald-950/20 border-l-emerald-500/50'
                          : week.weekPnL < 0
                          ? 'bg-red-950/20 border-l-red-500/50'
                          : 'bg-slate-900/60 border-l-slate-700'
                        : 'bg-slate-950/60 border-l-slate-800 opacity-60'
                    }`}
                  >
                    <div>
                      {/* Week Header Tag & Win Rate Pill */}
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-mono text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                          Week {week.weekIndex}
                        </span>
                        {week.hasTradingDays && (
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md font-semibold border ${
                              week.weekPnL >= 0
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                : 'bg-red-500/10 text-red-300 border-red-500/30'
                            }`}
                          >
                            {week.weekWinRate}% WR
                          </span>
                        )}
                      </div>

                      {/* Weekly Net PnL */}
                      <div className="mt-0.5">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-tight block">
                          Week P&L
                        </span>
                        <div
                          className={`font-mono font-extrabold text-base leading-tight ${
                            week.weekPnL > 0.001
                              ? 'text-emerald-400'
                              : week.weekPnL < -0.001
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {week.weekPnL > 0 ? '+' : ''}${week.weekPnL.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Bottom: Accumulation Progress & Win/Loss Breakdown */}
                    <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1">
                      {week.hasTradingDays ? (
                        <>
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-slate-400 text-[10px]">Month Accum:</span>
                            <span
                              className={`font-bold ${
                                week.runningAccumPnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                              }`}
                            >
                              {week.runningAccumPnL >= 0 ? '+' : ''}${week.runningAccumPnL.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                            <span>{week.weekTrades} {week.weekTrades === 1 ? 'trade' : 'trades'}</span>
                            <span>
                              <span className="text-emerald-400 font-semibold">{week.weekWins}W</span> - <span className="text-red-400 font-semibold">{week.weekLosses}L</span>
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="text-[11px] text-slate-400 italic">No executions</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Day Details Modal */}
      {selectedDay && (
        <DayDetailsModal
          dayData={selectedDay}
          onClose={() => setSelectedDay(null)}
          onOpenTradeModal={onOpenTradeModal}
          onLogTradeForDay={onLogTradeWithDate}
          onDeleteTrade={onDeleteTrade}
        />
      )}
    </div>
  );
};

