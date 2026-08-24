import React, { useState } from 'react';
import { CalendarDayData, Trade } from '../../types/journal';
import { X, Plus, DollarSign, ListOrdered, TrendingUp, TrendingDown, Trash2, Edit3, AlertTriangle } from 'lucide-react';

interface DayDetailsModalProps {
  dayData: CalendarDayData | null;
  onClose: () => void;
  onOpenTradeModal: (trade?: Trade) => void;
  onLogTradeForDay: (dateStr: string) => void;
  onDeleteTrade?: (tradeId: string) => void;
}

export const DayDetailsModal: React.FC<DayDetailsModalProps> = ({
  dayData,
  onClose,
  onOpenTradeModal,
  onLogTradeForDay,
  onDeleteTrade,
}) => {
  const [tradeToDelete, setTradeToDelete] = useState<Trade | null>(null);

  if (!dayData) return null;

  const isProfitable = dayData.netPnL >= 0;
  const winRate = dayData.tradeCount > 0 ? Math.round((dayData.winCount / dayData.tradeCount) * 100) : 0;

  const handleConfirmDelete = () => {
    if (tradeToDelete && onDeleteTrade) {
      onDeleteTrade(tradeToDelete.Trade_ID);
      setTradeToDelete(null);
      // Close modal so calendar refresh presents updated state cleanly
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#131B2E] border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-white tracking-tight">Session Breakdown</h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
                {dayData.date}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Executions & risk metrics recorded on this date</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Day Metric Summary Bar */}
        <div className="grid grid-cols-3 gap-3 p-5 border-b border-slate-800/80 bg-slate-950/40">
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Session P&L</span>
            <div className={`font-mono text-xl font-extrabold mt-0.5 ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
              {isProfitable ? `+$${dayData.netPnL.toLocaleString()}` : `-$${Math.abs(dayData.netPnL).toLocaleString()}`}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Session Win Rate</span>
            <div className="font-mono text-xl font-extrabold text-white mt-0.5">
              {winRate}%
              <span className="text-xs text-slate-400 font-normal ml-1.5">
                ({dayData.winCount}W - {dayData.lossCount}L)
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Total Trades</span>
            <div className="font-mono text-xl font-extrabold text-slate-200 mt-0.5">
              {dayData.tradeCount} <span className="text-xs text-slate-400 font-normal">Fills</span>
            </div>
          </div>
        </div>

        {/* Trades List */}
        <div className="p-5 flex-1 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Executions ({dayData.trades.length})
            </span>
            <button
              onClick={() => {
                onClose();
                onLogTradeForDay(dayData.date);
              }}
              className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Execution on {dayData.date}</span>
            </button>
          </div>

          {dayData.trades.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              No executions recorded for this date.
            </div>
          ) : (
            dayData.trades.map((trade) => {
              const isWin = trade.Net_PnL >= 0;
              return (
                <div
                  key={trade.Trade_ID}
                  className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg border ${
                        isWin
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-red-500/10 border-red-500/30 text-red-400'
                      }`}
                    >
                      {isWin ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{trade.Pair}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            trade.Side === 'Long'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}
                        >
                          {trade.Side}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {trade.Date_Time.includes('T') ? trade.Date_Time.split('T')[1].substring(0, 5) : ''}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          ({trade.Trade_ID})
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {trade.Position_Size ? `Size: ${trade.Position_Size} • ` : ''}R:R 1:{trade.Risk_Reward}
                      </p>
                      {trade.Setup_Name && (
                        <span className="inline-block text-[10px] text-teal-400 font-medium mt-1">
                          Setup: {trade.Setup_Name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className={`font-mono font-bold text-base ${isWin ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isWin ? `+$${trade.Net_PnL.toLocaleString()}` : `-$${Math.abs(trade.Net_PnL).toLocaleString()}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
                      <button
                        onClick={() => {
                          onClose();
                          onOpenTradeModal(trade);
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                        title="Edit trade"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteTrade && (
                        <button
                          onClick={() => setTradeToDelete(trade)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/30 transition-colors cursor-pointer"
                          title="Delete trade"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Delete Confirmation Alert Modal */}
      {tradeToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#131B2E] border border-red-500/40 w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Delete Trade {tradeToDelete.Trade_ID}?</h4>
                <p className="text-xs text-slate-400">{tradeToDelete.Pair} • {tradeToDelete.Side}</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure? Removing this will instantly update session P&L, monthly stats, and weekly accumulation totals.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setTradeToDelete(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

