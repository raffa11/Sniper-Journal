import React, { useState, useMemo } from 'react';
import { Trade, PlaybookSetup } from '../../types/journal';
import { 
  Plus, 
  Search, 
  Download, 
  Filter, 
  ArrowUpDown, 
  TrendingUp, 
  TrendingDown, 
  Trash2, 
  Edit3,
  ListOrdered,
  AlertTriangle,
  CheckSquare,
  Square,
  X,
  RefreshCw
} from 'lucide-react';

interface TradesViewProps {
  trades: Trade[];
  playbook: PlaybookSetup[];
  onOpenTradeModal: (trade?: Trade) => void;
  onDeleteTrade: (tradeId: string) => void;
  onBatchDeleteTrades?: (tradeIds: string[]) => void;
  onClearAllTrades?: () => void;
}

export const TradesView: React.FC<TradesViewProps> = ({
  trades,
  playbook,
  onOpenTradeModal,
  onDeleteTrade,
  onBatchDeleteTrades,
  onClearAllTrades,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sideFilter, setSideFilter] = useState<'ALL' | 'Long' | 'Short'>('ALL');
  const [resultFilter, setResultFilter] = useState<'ALL' | 'WIN' | 'LOSS' | 'BE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Executed' | 'Missed' | 'Error'>('ALL');

  // Sorting
  const [sortField, setSortField] = useState<keyof Trade>('Date_Time');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Multi-selection for batch deletion
  const [selectedTradeIds, setSelectedTradeIds] = useState<Set<string>>(new Set());

  // Delete Confirmation Modal State
  const [tradePendingDelete, setTradePendingDelete] = useState<Trade | null>(null);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState(false);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const handleSort = (field: keyof Trade) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Filtered & Sorted Trades
  const filteredTrades = useMemo(() => {
    return trades
      .filter((t) => {
        const matchesSearch =
          t.Trade_ID.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.Pair.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (t.Setup_Name && t.Setup_Name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (t.Notes && t.Notes.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesSide = sideFilter === 'ALL' || t.Side === sideFilter;

        const matchesResult =
          resultFilter === 'ALL' ||
          (resultFilter === 'WIN' && t.Net_PnL > 0.001) ||
          (resultFilter === 'LOSS' && t.Net_PnL < -0.001) ||
          (resultFilter === 'BE' && Math.abs(t.Net_PnL) <= 0.001);

        const matchesStatus = statusFilter === 'ALL' || t.Status === statusFilter;

        return matchesSearch && matchesSide && matchesResult && matchesStatus;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (typeof valA === 'string') {
          return sortDirection === 'asc'
            ? (valA as string).localeCompare(valB as string)
            : (valB as string).localeCompare(valA as string);
        }

        const numA = Number(valA) || 0;
        const numB = Number(valB) || 0;
        return sortDirection === 'asc' ? numA - numB : numB - numA;
      });
  }, [trades, searchQuery, sideFilter, resultFilter, statusFilter, sortField, sortDirection]);

  // Aggregate stats of current filtered view
  const filteredSummary = useMemo(() => {
    let pnl = 0;
    let wins = 0;
    let losses = 0;

    filteredTrades.forEach((t) => {
      pnl += t.Net_PnL;
      if (t.Net_PnL > 0.001) wins++;
      else if (t.Net_PnL < -0.001) losses++;
    });

    const winRate = filteredTrades.length > 0 ? Math.round((wins / filteredTrades.length) * 100) : 0;
    return {
      totalPnL: Math.round(pnl * 100) / 100,
      winRate,
      count: filteredTrades.length,
      wins,
      losses,
    };
  }, [filteredTrades]);

  // Selection helpers
  const toggleSelectTrade = (tradeId: string) => {
    setSelectedTradeIds((prev) => {
      const next = new Set(prev);
      if (next.has(tradeId)) {
        next.delete(tradeId);
      } else {
        next.add(tradeId);
      }
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    if (paginatedTrades.every((t) => selectedTradeIds.has(t.Trade_ID))) {
      // Unselect all visible
      setSelectedTradeIds((prev) => {
        const next = new Set(prev);
        paginatedTrades.forEach((t) => next.delete(t.Trade_ID));
        return next;
      });
    } else {
      // Select all visible
      setSelectedTradeIds((prev) => {
        const next = new Set(prev);
        paginatedTrades.forEach((t) => next.add(t.Trade_ID));
        return next;
      });
    }
  };

  const clearSelection = () => {
    setSelectedTradeIds(new Set());
  };

  // Selected trades summary
  const selectedTradesSummary = useMemo(() => {
    const selectedList = trades.filter((t) => selectedTradeIds.has(t.Trade_ID));
    const totalPnL = selectedList.reduce((acc, t) => acc + t.Net_PnL, 0);
    return {
      count: selectedList.length,
      totalPnL: Math.round(totalPnL * 100) / 100,
      trades: selectedList,
    };
  }, [trades, selectedTradeIds]);

  // Single Delete Handler
  const confirmSingleDelete = () => {
    if (tradePendingDelete) {
      onDeleteTrade(tradePendingDelete.Trade_ID);
      setSelectedTradeIds((prev) => {
        const next = new Set(prev);
        next.delete(tradePendingDelete.Trade_ID);
        return next;
      });
      setTradePendingDelete(null);
    }
  };

  // Batch Delete Handler
  const confirmBatchDelete = () => {
    const ids = Array.from(selectedTradeIds);
    if (ids.length === 0) return;

    if (onBatchDeleteTrades) {
      onBatchDeleteTrades(ids);
    } else {
      ids.forEach((id) => onDeleteTrade(id));
    }
    clearSelection();
    setIsBatchDeleteModalOpen(false);
  };

  // Pagination Slice
  const totalPages = Math.ceil(filteredTrades.length / pageSize) || 1;
  const paginatedTrades = filteredTrades.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const isAllVisibleSelected = paginatedTrades.length > 0 && paginatedTrades.every((t) => selectedTradeIds.has(t.Trade_ID));

  // CSV Export helper
  const handleExportCSV = () => {
    const headers = [
      'Trade_ID',
      'Date_Time',
      'Pair',
      'Side',
      'Leverage',
      'Entry_Price',
      'Exit_Price',
      'Position_Size',
      'Gross_PnL',
      'Net_PnL',
      'Risk_Reward',
      'Fees',
      'Status',
      'Notes',
      'Setup_Name',
    ];

    const rows = filteredTrades.map((t) => [
      t.Trade_ID,
      t.Date_Time,
      t.Pair,
      t.Side,
      t.Leverage,
      t.Entry_Price,
      t.Exit_Price,
      t.Position_Size,
      t.Gross_PnL,
      t.Net_PnL,
      t.Risk_Reward,
      t.Fees,
      t.Status,
      `"${(t.Notes || '').replace(/"/g, '""')}"`,
      `"${(t.Setup_Name || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `sniper_journal_trades_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="trades-view" className="space-y-6">
      {/* Top Header & Export */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Execution Ledger</h2>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
              {trades.length} Executions
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Full audit ledger of fills, commissions, and trade setup attributions. Delete or edit any execution to automatically sync all metrics and weekly accumulations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {trades.length > 0 && onClearAllTrades && (
            <button
              onClick={() => setIsClearAllModalOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 border border-slate-700 hover:border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Clear all trade executions from local ledger"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-400" />
              <span>Clear Executions</span>
            </button>
          )}

          {trades.length > 0 && (
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Export CSV</span>
            </button>
          )}

          <button
            onClick={() => onOpenTradeModal()}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/15 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-slate-950" />
            <span>+ Execution</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search pair, ID, setup, notes..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Side Filter */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            {(['ALL', 'Long', 'Short'] as const).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSideFilter(s);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  sideFilter === s
                    ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s === 'ALL' ? 'All Sides' : s}
              </button>
            ))}
          </div>

          {/* Result Filter */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            {(['ALL', 'WIN', 'LOSS', 'BE'] as const).map((r) => (
              <button
                key={r}
                onClick={() => {
                  setResultFilter(r);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  resultFilter === r
                    ? 'bg-slate-800 text-emerald-400 shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r === 'ALL' ? 'All Results' : r}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            {(['ALL', 'Executed', 'Missed', 'Error'] as const).map((st) => (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-800 text-slate-200 shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Status' : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Floating / Sticky Batch Action Bar */}
      {selectedTradeIds.size > 0 && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-mono font-bold text-xs border border-indigo-500/30">
              {selectedTradeIds.size}
            </span>
            <div>
              <span className="text-xs font-bold text-white">
                {selectedTradeIds.size} {selectedTradeIds.size === 1 ? 'Trade' : 'Trades'} Selected
              </span>
              <span className="text-xs text-slate-400 block font-mono">
                Combined Net P&L:{' '}
                <strong
                  className={
                    selectedTradesSummary.totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }
                >
                  {selectedTradesSummary.totalPnL >= 0 ? '+' : ''}${selectedTradesSummary.totalPnL.toLocaleString()}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              onClick={clearSelection}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              onClick={() => setIsBatchDeleteModalOpen(true)}
              className="px-4 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-red-500/10"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Delete Selected ({selectedTradeIds.size})</span>
            </button>
          </div>
        </div>
      )}

      {/* Filtered Subset Quick Analytics */}
      <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 px-2">
        <div className="flex items-center gap-4">
          <span>
            Showing <strong className="text-white font-mono">{filteredTrades.length}</strong> of {trades.length} records
          </span>
          <span>
            Filtered PnL:{' '}
            <strong
              className={`font-mono font-bold ${
                filteredSummary.totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {filteredSummary.totalPnL >= 0 ? '+' : ''}${filteredSummary.totalPnL.toLocaleString()}
            </strong>
          </span>
          <span>
            Win Rate: <strong className="text-white font-mono">{filteredSummary.winRate}%</strong> ({filteredSummary.wins}W / {filteredSummary.losses}L)
          </span>
        </div>

        <div className="flex items-center gap-2 mt-2 sm:mt-0">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-slate-300 font-mono text-xs focus:outline-none"
          >
            <option value={10}>10</option>
            <option value={15}>15</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Trades Table */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-semibold uppercase tracking-wider select-none">
                <th className="py-3.5 px-3 w-10 text-center">
                  <button
                    onClick={toggleSelectAllVisible}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title={isAllVisibleSelected ? 'Deselect visible' : 'Select all visible'}
                  >
                    {isAllVisibleSelected ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th
                  onClick={() => handleSort('Trade_ID')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1">
                    <span>Trade ID</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('Date_Time')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1">
                    <span>Date & Time</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('Pair')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1">
                    <span>Instrument</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4">Side</th>
                <th className="py-3.5 px-4">Lev.</th>
                <th className="py-3.5 px-4">Size</th>
                <th
                  onClick={() => handleSort('Net_PnL')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1">
                    <span>P&L</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('Risk_Reward')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1">
                    <span>R:R</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Setup Model</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60 font-medium">
              {paginatedTrades.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-slate-400">
                    <ListOrdered className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                    {trades.length === 0 ? (
                      <div className="space-y-3">
                        <p className="text-sm font-semibold text-slate-300">No executions recorded yet.</p>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto">
                          Your journal starts clean. Click below to record your first execution.
                        </p>
                        <button
                          onClick={() => onOpenTradeModal()}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer mt-2"
                        >
                          <Plus className="w-4 h-4 text-slate-950" />
                          <span>+ New Execution</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No executions matching your search or filter criteria.</p>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedTrades.map((t) => {
                  const isProfit = t.Net_PnL > 0.001;
                  const isLoss = t.Net_PnL < -0.001;
                  const isSelected = selectedTradeIds.has(t.Trade_ID);

                  return (
                    <tr
                      key={t.Trade_ID}
                      className={`transition-colors group ${
                        isSelected
                          ? 'bg-indigo-950/30 hover:bg-indigo-950/40'
                          : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3.5 px-3 text-center">
                        <button
                          onClick={() => toggleSelectTrade(t.Trade_ID)}
                          className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-600" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                        {t.Trade_ID}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                        {t.Date_Time.replace('T', ' ')}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-white">
                        {t.Pair}
                      </td>
                      <td className="py-3.5 px-4">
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
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {t.Leverage}x
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {t.Position_Size}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-mono font-extrabold text-sm ${
                            isProfit ? 'text-emerald-400' : isLoss ? 'text-red-400' : 'text-slate-300'
                          }`}
                        >
                          {isProfit ? `+$${t.Net_PnL.toLocaleString()}` : isLoss ? `-$${Math.abs(t.Net_PnL).toLocaleString()}` : '$0.00'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-teal-300">
                        1:{t.Risk_Reward}
                      </td>
                      <td className="py-3.5 px-4">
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
                      <td className="py-3.5 px-4 text-slate-300 truncate max-w-[150px]" title={t.Setup_Name}>
                        {t.Setup_Name || <span className="text-slate-500 italic">Discretionary</span>}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onOpenTradeModal(t)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                            title="Edit trade"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setTradePendingDelete(t)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/30 transition-colors cursor-pointer"
                            title="Delete trade"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between text-xs text-slate-400">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Single Delete Confirmation Modal */}
      {tradePendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#131B2E] border border-red-500/40 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Trade Execution?</h3>
                <p className="text-xs text-slate-400">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Trade ID:</span>
                <span className="font-mono font-bold text-white">{tradePendingDelete.Trade_ID}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Instrument & Side:</span>
                <span className="font-bold text-white">
                  {tradePendingDelete.Pair} ({tradePendingDelete.Side})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Date & Time:</span>
                <span className="font-mono text-slate-300">{tradePendingDelete.Date_Time.replace('T', ' ')}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                <span className="text-slate-400">Realized P&L:</span>
                <span
                  className={`font-mono font-extrabold text-sm ${
                    tradePendingDelete.Net_PnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {tradePendingDelete.Net_PnL >= 0 ? '+' : ''}${tradePendingDelete.Net_PnL.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Deleting this record will instantly recalculate all system SQN, expectancy, win-rate metrics, calendar heatmaps, and weekly accumulation totals.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTradePendingDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSingleDelete}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Delete Confirmation Modal */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#131B2E] border border-red-500/40 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Delete {selectedTradeIds.size} Executions?
                </h3>
                <p className="text-xs text-slate-400">Batch deletion audit warning</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Total Trades to Delete:</span>
                <span className="font-mono font-bold text-white">{selectedTradeIds.size}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Combined P&L Impact:</span>
                <span
                  className={`font-mono font-extrabold text-sm ${
                    selectedTradesSummary.totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {selectedTradesSummary.totalPnL >= 0 ? '+' : ''}${selectedTradesSummary.totalPnL.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              All {selectedTradeIds.size} records will be permanently removed. The dashboard, calendar heatmap, and weekly accumulation totals will be instantly updated.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsBatchDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmBatchDelete}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Delete {selectedTradeIds.size} Executions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Confirmation Modal */}
      {isClearAllModalOpen && onClearAllTrades && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#131B2E] border border-red-500/40 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Clear All {trades.length} Executions?</h3>
                <p className="text-xs text-slate-400">Reset journal ledger to 0 executions</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              This will remove all <strong className="text-white font-mono">{trades.length}</strong> execution records from your journal, resetting your dashboard metrics and calendar history so you can start with a clean slate.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsClearAllModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllTrades();
                  setIsClearAllModalOpen(false);
                  clearSelection();
                }}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Clear All Executions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

