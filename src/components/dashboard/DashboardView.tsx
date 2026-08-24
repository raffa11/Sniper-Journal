import React from 'react';
import { 
  DashboardStats, 
  Trade, 
  CalendarDayData, 
  PlaybookSetup, 
  ActiveTab 
} from '../../types/journal';
import { MetricCard } from './MetricCard';
import { EquityChart } from './EquityChart';
import { DailyPnLBarChart } from './DailyPnLBarChart';
import { 
  DollarSign, 
  Percent, 
  Zap, 
  ShieldCheck, 
  Target, 
  Flame, 
  Scale, 
  Receipt,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  BookOpen,
  Trash2,
  Edit3
} from 'lucide-react';

interface DashboardViewProps {
  stats: DashboardStats;
  trades: Trade[];
  calendarData: CalendarDayData[];
  playbook: PlaybookSetup[];
  setActiveTab: (tab: ActiveTab) => void;
  onOpenTradeModal: (trade?: Trade) => void;
  onDeleteTrade?: (tradeId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  trades,
  calendarData,
  playbook,
  setActiveTab,
  onOpenTradeModal,
  onDeleteTrade,
}) => {
  // Aggregate pair performance
  const pairPerformance = React.useMemo(() => {
    const map: Record<string, { trades: number; pnl: number; wins: number }> = {};
    trades.forEach((t) => {
      if (!map[t.Pair]) {
        map[t.Pair] = { trades: 0, pnl: 0, wins: 0 };
      }
      map[t.Pair].trades += 1;
      map[t.Pair].pnl += t.Net_PnL;
      if (t.Net_PnL > 0) map[t.Pair].wins += 1;
    });

    return Object.entries(map)
      .map(([pair, data]) => ({
        pair,
        trades: data.trades,
        pnl: Math.round(data.pnl * 100) / 100,
        winRate: Math.round((data.wins / data.trades) * 100),
      }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  // Aggregate setup performance
  const setupPerformance = React.useMemo(() => {
    const map: Record<string, { trades: number; pnl: number; wins: number }> = {};
    trades.forEach((t) => {
      const name = t.Setup_Name || 'Unassigned Setup';
      if (!map[name]) {
        map[name] = { trades: 0, pnl: 0, wins: 0 };
      }
      map[name].trades += 1;
      map[name].pnl += t.Net_PnL;
      if (t.Net_PnL > 0) map[name].wins += 1;
    });

    return Object.entries(map)
      .map(([name, data]) => ({
        name,
        trades: data.trades,
        pnl: Math.round(data.pnl * 100) / 100,
        winRate: Math.round((data.wins / data.trades) * 100),
      }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  const recentTrades = trades.slice(0, 5);

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <MetricCard
          id="metric-net-profit"
          title="Total Realized P&L"
          value={stats.Net_Profit >= 0 ? `+$${stats.Net_Profit.toLocaleString()}` : `-$${Math.abs(stats.Net_Profit).toLocaleString()}`}
          subtitle={`${stats.Win_Count} Wins / ${stats.Loss_Count} Losses • Cumulative`}
          icon={DollarSign}
          variant={stats.Net_Profit >= 0 ? 'emerald' : 'red'}
        />

        <MetricCard
          id="metric-win-rate"
          title="Win Rate"
          value={`${stats.Win_Rate.toFixed(1)}%`}
          subtitle={`${stats.Win_Count} Wins / ${stats.Loss_Count} Losses (${stats.BreakEven_Count} BE)`}
          icon={Percent}
          variant={stats.Win_Rate >= 50 ? 'emerald' : 'amber'}
          badge={`${stats.Total_Trades} Trades`}
        />

        <MetricCard
          id="metric-profit-factor"
          title="Profit Factor"
          value={stats.Profit_Factor >= 99 ? '∞' : stats.Profit_Factor.toFixed(2)}
          subtitle={stats.Profit_Factor >= 2 ? 'Institutional Quality' : stats.Profit_Factor >= 1.3 ? 'Consistent Edge' : 'Needs Optimization'}
          icon={Zap}
          variant={stats.Profit_Factor >= 1.5 ? 'emerald' : stats.Profit_Factor >= 1.0 ? 'cyan' : 'red'}
        />

        <MetricCard
          id="metric-expectancy"
          title="Trade Expectancy"
          value={stats.Expectancy >= 0 ? `+$${stats.Expectancy.toFixed(2)}` : `-$${Math.abs(stats.Expectancy).toFixed(2)}`}
          subtitle="Avg Expected Return Per Trade"
          icon={Target}
          variant={stats.Expectancy >= 0 ? 'emerald' : 'red'}
        />

        <MetricCard
          id="metric-streaks"
          title="Max Streaks"
          value={`${stats.Max_Win_Streak}W / ${stats.Max_Loss_Streak}L`}
          subtitle={stats.Current_Streak.count > 0 ? `Current: ${stats.Current_Streak.count} ${stats.Current_Streak.type}` : 'Neutral'}
          icon={Flame}
          variant="amber"
        />
      </div>

      {/* Interactive Charts: Equity Curve & Daily PnL Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EquityChart trades={trades} />
        <DailyPnLBarChart calendarData={calendarData} />
      </div>

      {/* Execution Edge Breakdown Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Risk / Reward & Average Win/Loss */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-white tracking-wide">Risk & Edge Ratio</span>
            <Scale className="w-4 h-4 text-emerald-400" />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-xs text-slate-400">Average Win</span>
              <span className="font-mono font-bold text-emerald-400">+${stats.Avg_Win.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-xs text-slate-400">Average Loss</span>
              <span className="font-mono font-bold text-red-400">-${stats.Avg_Loss.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-xs text-slate-400">Win / Loss Ratio</span>
              <span className="font-mono font-bold text-slate-200">
                {stats.Avg_Loss > 0 ? (stats.Avg_Win / stats.Avg_Loss).toFixed(2) : 'N/A'}x
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-xs text-slate-400">Average Risk:Reward</span>
              <span className="font-mono font-bold text-teal-300">1:{stats.Avg_Risk_Reward.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Top Performing Instruments */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-white tracking-wide">Performance by Instrument</span>
            <span className="text-xs text-slate-400 font-mono">{pairPerformance.length} Pairs</span>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {pairPerformance.map((item) => (
              <div
                key={item.pair}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 transition-colors"
              >
                <div>
                  <span className="font-mono font-bold text-sm text-white">{item.pair}</span>
                  <span className="block text-[11px] text-slate-400">
                    {item.trades} trades • {item.winRate}% win rate
                  </span>
                </div>
                <span
                  className={`font-mono font-bold text-sm ${
                    item.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {item.pnl >= 0 ? '+' : ''}${item.pnl.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Setup Edge Attribution */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-white tracking-wide">Playbook Setup Attribution</span>
            <button
              onClick={() => setActiveTab('playbook')}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium cursor-pointer"
            >
              Playbook <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {setupPerformance.map((item) => (
              <div
                key={item.name}
                className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-xs text-slate-200 truncate max-w-[180px]" title={item.name}>
                    {item.name}
                  </span>
                  <span
                    className={`font-mono font-bold text-xs ${
                      item.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {item.pnl >= 0 ? '+' : ''}${item.pnl.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{item.trades} Executions</span>
                  <span className="font-mono text-emerald-400/90">{item.winRate}% WR</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Trade Executions Quick Table */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-sm font-bold text-white tracking-wide">Recent Executions</span>
            <p className="text-xs text-slate-400 mt-0.5">Latest fills synced with your Google Sheets ledger</p>
          </div>
          <button
            onClick={() => setActiveTab('trades')}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 font-medium transition-colors cursor-pointer"
          >
            <span>View Executions</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-3">Trade ID</th>
                <th className="pb-3">Date & Time</th>
                <th className="pb-3">Instrument</th>
                <th className="pb-3">Side</th>
                <th className="pb-3">R:R</th>
                <th className="pb-3">P&L</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {recentTrades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <p className="text-xs text-slate-400">No executions recorded yet.</p>
                    <button
                      onClick={() => onOpenTradeModal()}
                      className="mt-2 text-xs text-emerald-400 hover:text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      + Record first execution
                    </button>
                  </td>
                </tr>
              ) : (
                recentTrades.map((t) => (
                <tr key={t.Trade_ID} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 font-mono text-slate-300 font-bold">{t.Trade_ID}</td>
                  <td className="py-3 text-slate-400">{t.Date_Time.replace('T', ' ')}</td>
                  <td className="py-3 font-bold text-white">{t.Pair}</td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        t.Side === 'Long'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {t.Side.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 font-mono text-teal-300">1:{t.Risk_Reward}</td>
                  <td className="py-3">
                    <span
                      className={`font-mono font-bold text-sm ${
                        t.Net_PnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {t.Net_PnL >= 0 ? '+' : ''}${t.Net_PnL.toLocaleString()}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        t.Status === 'Executed'
                          ? 'bg-slate-800 text-slate-300'
                          : t.Status === 'Missed'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {t.Status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onOpenTradeModal(t)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                        title="Edit trade"
                      >
                        Edit
                      </button>
                      {onDeleteTrade && (
                        <button
                          onClick={() => {
                            if (confirm(`Delete execution record ${t.Trade_ID}?`)) {
                              onDeleteTrade(t.Trade_ID);
                            }
                          }}
                          className="p-1 rounded bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/30 transition-colors cursor-pointer"
                          title="Delete trade"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
