import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  RotateCw, 
  SlidersHorizontal,
  DollarSign,
  Percent,
  Flame,
  ShieldAlert
} from 'lucide-react';
import { DashboardStats } from '../../types/journal';

interface HeaderProps {
  stats: DashboardStats;
  onRefresh: () => void;
  isLoading: boolean;
  selectedPair: string;
  setSelectedPair: (pair: string) => void;
  availablePairs: string[];
}

export const Header: React.FC<HeaderProps> = ({
  stats,
  onRefresh,
  isLoading,
  selectedPair,
  setSelectedPair,
  availablePairs,
}) => {
  const isNetPositive = stats.Net_Profit >= 0;

  return (
    <header 
      id="sniper-header"
      className="h-16 border-b border-slate-800 bg-[#0F172A]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20"
    >
      {/* Left: Quick Pair Filter & Live Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400">Pair Filter:</span>
          <select
            id="pair-filter-select"
            value={selectedPair}
            onChange={(e) => setSelectedPair(e.target.value)}
            className="bg-transparent text-emerald-400 font-semibold focus:outline-none cursor-pointer"
          >
            <option value="ALL" className="bg-slate-900 text-slate-200">All Instruments ({availablePairs.length})</option>
            {availablePairs.map((pair) => (
              <option key={pair} value={pair} className="bg-slate-900 text-slate-200">{pair}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Quick Performance Snapshot Ticker */}
      <div className="flex items-center gap-5">
        {/* Net Profit Pill */}
        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block leading-none font-medium">Net Realized PnL</span>
            <span className={`font-mono font-bold text-base leading-tight ${isNetPositive ? 'text-emerald-400' : 'text-red-400'}`}>
              {isNetPositive ? `+$${stats.Net_Profit.toLocaleString()}` : `-$${Math.abs(stats.Net_Profit).toLocaleString()}`}
            </span>
          </div>
          <div className={`p-1.5 rounded-lg border ${
            isNetPositive 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            {isNetPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          </div>
        </div>

        {/* Win Rate Pill */}
        <div className="hidden sm:flex items-center gap-2 pl-4 border-l border-slate-800">
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block leading-none font-medium">Win Rate</span>
            <span className="font-mono font-bold text-base text-slate-100 leading-tight">
              {stats.Win_Rate.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Streak Pill */}
        {stats.Current_Streak.count > 0 && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs">
            <Flame className={`w-3.5 h-3.5 ${stats.Current_Streak.type === 'WIN' ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span className="text-slate-400">Streak:</span>
            <span className={`font-mono font-bold ${stats.Current_Streak.type === 'WIN' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {stats.Current_Streak.count} {stats.Current_Streak.type}
            </span>
          </div>
        )}

        {/* Sync / Refresh Button */}
        <button
          id="btn-refresh-data"
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh data from database"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
        >
          <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
        </button>
      </div>
    </header>
  );
};
