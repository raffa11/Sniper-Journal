import React, { useState, useEffect } from 'react';
import { Trade, TradeSide, TradeStatus, PlaybookSetup } from '../../types/journal';
import { generateUniqueTradeId } from '../../services/apiService';
import { X, DollarSign, Calculator, Percent, Sparkles } from 'lucide-react';

interface TradeModalProps {
  trade?: Trade | null;
  initialDate?: string;
  playbook: PlaybookSetup[];
  onClose: () => void;
  onSave: (trade: Trade) => void;
  onDelete?: (tradeId: string) => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  trade,
  initialDate,
  playbook,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEditing = !!trade;

  const [tradeId, setTradeId] = useState(
    trade?.Trade_ID || generateUniqueTradeId()
  );
  const [dateTime, setDateTime] = useState(
    trade?.Date_Time ||
      (initialDate
        ? `${initialDate}T${new Date().toTimeString().split(' ')[0]}`
        : new Date().toISOString().slice(0, 16))
  );
  const [pair, setPair] = useState(trade?.Pair || 'EUR/USD');
  const [side, setSide] = useState<TradeSide>(trade?.Side || 'Long');
  const [leverage, setLeverage] = useState(trade?.Leverage || 20);
  const [positionSize, setPositionSize] = useState<number | string>(trade?.Position_Size || 1.0);
  const [pnl, setPnl] = useState<number | string>(trade?.Net_PnL ?? '');
  const [riskReward, setRiskReward] = useState<number | string>(trade?.Risk_Reward ?? 2.5);
  const [status, setStatus] = useState<TradeStatus>(trade?.Status || 'Executed');
  const [setupName, setSetupName] = useState(trade?.Setup_Name || '');
  const [notes, setNotes] = useState(trade?.Notes || '');

  const handlePnlChange = (val: string) => {
    setPnl(val);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalPnl = pnl !== '' ? Number(pnl) : 0;

    onSave({
      Trade_ID: tradeId,
      Date_Time: dateTime,
      Pair: pair.trim(),
      Side: side,
      Leverage: Number(leverage) || 1,
      Entry_Price: 0,
      Exit_Price: 0,
      Position_Size: Number(positionSize) || 1,
      Gross_PnL: finalPnl,
      Net_PnL: finalPnl,
      Risk_Reward: Number(riskReward) || 0,
      Fees: 0,
      Status: status,
      Notes: notes.trim(),
      Setup_Name: setupName.trim(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#131B2E] border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-tight">
                {isEditing ? 'Edit Execution' : 'New Execution'}
              </h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
                {tradeId}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Syncs with your Google Sheet `Trades` tab & updates performance statistics
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Pair & Side Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Instrument / Pair *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. EUR/USD, BTC/USDT, NAS100"
                value={pair}
                onChange={(e) => setPair(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Position Side *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSide('Long')}
                  className={`py-2 px-3 rounded-xl font-bold text-xs uppercase transition-all cursor-pointer ${
                    side === 'Long'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-900 text-slate-400 border border-slate-700 hover:text-white'
                  }`}
                >
                  ▲ Long (Buy)
                </button>
                <button
                  type="button"
                  onClick={() => setSide('Short')}
                  className={`py-2 px-3 rounded-xl font-bold text-xs uppercase transition-all cursor-pointer ${
                    side === 'Short'
                      ? 'bg-red-500 text-white shadow-md shadow-red-500/20'
                      : 'bg-slate-900 text-slate-400 border border-slate-700 hover:text-white'
                  }`}
                >
                  ▼ Short (Sell)
                </button>
              </div>
            </div>
          </div>

          {/* Execution Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Date & Time
              </label>
              <input
                type="datetime-local"
                value={dateTime.includes('T') ? dateTime.substring(0, 16) : dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Position Size
              </label>
              <input
                type="number"
                step="any"
                placeholder="Lots / Contracts"
                value={positionSize}
                onChange={(e) => setPositionSize(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Leverage
              </label>
              <select
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono cursor-pointer"
              >
                <option value={1}>1x (Spot)</option>
                <option value={5}>5x</option>
                <option value={10}>10x</option>
                <option value={20}>20x</option>
                <option value={50}>50x</option>
                <option value={100}>100x</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TradeStatus)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono cursor-pointer"
              >
                <option value="Executed">Executed</option>
                <option value="Missed">Missed Setup</option>
                <option value="Error">Execution Error</option>
              </select>
            </div>
          </div>

          {/* PnL & Financial Outcomes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase">
                  Realized P&L ($) *
                </label>
                {pnl !== '' && (
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      Number(pnl) > 0.001
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : Number(pnl) < -0.001
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {Number(pnl) > 0.001 ? 'PROFIT (WIN)' : Number(pnl) < -0.001 ? 'LOSS' : 'BREAK-EVEN'}
                  </span>
                )}
              </div>
              <input
                type="number"
                step="any"
                required
                placeholder="e.g. 350 for profit, -150 for loss"
                value={pnl}
                onChange={(e) => handlePnlChange(e.target.value)}
                className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-extrabold focus:outline-none focus:border-emerald-500 ${
                  Number(pnl) > 0.001
                    ? 'text-emerald-400 border-emerald-500/40'
                    : Number(pnl) < -0.001
                    ? 'text-red-400 border-red-500/40'
                    : 'text-white'
                }`}
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Enter normal positive number for profit (e.g. <span className="text-emerald-400 font-mono">250</span>) or minus for loss (e.g. <span className="text-red-400 font-mono">-120</span>)
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase">
                  Risk : Reward (R:R)
                </label>
              </div>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 2.5 (1:2.5)"
                value={riskReward}
                onChange={(e) => setRiskReward(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-teal-300 font-mono font-bold focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Captured R-Multiple return (e.g. <span className="text-teal-300 font-mono">2.5</span>)
              </p>
            </div>
          </div>

          {/* Setup Association */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
              Assigned Playbook Setup Model
            </label>
            <select
              value={setupName}
              onChange={(e) => setSetupName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="">-- Discretionary / No Specific Setup --</option>
              {playbook.map((s) => (
                <option key={s.Setup_ID} value={s.Setup_Name}>
                  {s.Setup_Name} ({s.Pair} - Grade {s.Execution_Grade})
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
              Execution Commentary & Psychology Notes
            </label>
            <textarea
              rows={2}
              placeholder="Fills, spread slippage, psychology state, exit rationale..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            {isEditing && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Are you sure you want to delete this execution record?')) {
                    onDelete(trade.Trade_ID);
                    onClose();
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold transition-colors cursor-pointer"
              >
                Delete Execution
              </button>
            ) : (
              <div></div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                {isEditing ? 'Save Changes' : 'Save Execution'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
