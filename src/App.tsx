/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ActiveTab, 
  Trade, 
  PlaybookSetup, 
  DashboardStats, 
  CalendarDayData 
} from './types/journal';
import { ApiService, deduplicateTrades, deduplicatePlaybook } from './services/apiService';
import { computeDashboardStats, computeCalendarData } from './data/mockData';

// Layout
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

// Views
import { DashboardView } from './components/dashboard/DashboardView';
import { CalendarView } from './components/calendar/CalendarView';
import { PlaybookView } from './components/playbook/PlaybookView';
import { TradesView } from './components/trades/TradesView';
import { GASConnectorView } from './components/settings/GASConnectorView';

// Modals
import { TradeModal } from './components/trades/TradeModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [playbook, setPlaybook] = useState<PlaybookSetup[]>([]);
  const [stats, setStats] = useState<DashboardStats>(() => computeDashboardStats([]));
  const [calendarData, setCalendarData] = useState<CalendarDayData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPair, setSelectedPair] = useState('ALL');

  // Settings Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Trade Modal State
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [tradeToEdit, setTradeToEdit] = useState<Trade | null>(null);
  const [initialDateForTrade, setInitialDateForTrade] = useState<string | undefined>(undefined);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load all trades and playbook from ApiService
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedTrades, fetchedPlaybook, fetchedStats, fetchedCalendar] = await Promise.all([
        ApiService.getTrades(),
        ApiService.getPlaybook(),
        ApiService.getDashboardStats(),
        ApiService.getCalendarData(),
      ]);

      const sanitizedTrades = deduplicateTrades(fetchedTrades);
      const sanitizedPlaybook = deduplicatePlaybook(fetchedPlaybook);

      setTrades(sanitizedTrades);
      setPlaybook(sanitizedPlaybook);
      setStats(fetchedStats);
      setCalendarData(fetchedCalendar);
    } catch (err) {
      console.error('Error loading journal data:', err);
      showToast('Error syncing with database. Showing local cache.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Recalculate stats when pair filter changes or trades change
  const filteredTrades = useMemo(() => {
    if (selectedPair === 'ALL') return trades;
    return trades.filter((t) => t.Pair === selectedPair);
  }, [trades, selectedPair]);

  const currentStats = useMemo(() => {
    if (selectedPair === 'ALL') return stats;
    return computeDashboardStats(filteredTrades);
  }, [stats, filteredTrades, selectedPair]);

  const currentCalendarData = useMemo(() => {
    if (selectedPair === 'ALL') return calendarData;
    return computeCalendarData(filteredTrades);
  }, [calendarData, filteredTrades, selectedPair]);

  const availablePairs = useMemo(() => {
    const set = new Set<string>();
    trades.forEach((t) => set.add(t.Pair));
    return Array.from(set);
  }, [trades]);

  // Trade Handlers
  const handleOpenNewTrade = (initialDate?: string) => {
    setTradeToEdit(null);
    setInitialDateForTrade(initialDate);
    setIsTradeModalOpen(true);
  };

  const handleOpenEditTrade = (trade?: Trade) => {
    if (trade) {
      setTradeToEdit(trade);
      setInitialDateForTrade(undefined);
    } else {
      setTradeToEdit(null);
      setInitialDateForTrade(undefined);
    }
    setIsTradeModalOpen(true);
  };

  const handleSaveTrade = async (tradeData: Trade) => {
    if (tradeToEdit) {
      await ApiService.editTrade(tradeData);
      showToast(`Trade ${tradeData.Trade_ID} updated successfully.`);
    } else {
      await ApiService.addTrade(tradeData);
      showToast(`Trade execution ${tradeData.Trade_ID} recorded.`);
    }
    await loadData();
  };

  const handleDeleteTrade = async (tradeId: string) => {
    const tradeToDelete = trades.find((t) => t.Trade_ID === tradeId);
    const updated = trades.filter((t) => t.Trade_ID !== tradeId);
    // Optimistically update React state immediately for instant feedback
    setTrades(updated);
    setStats(computeDashboardStats(updated));
    setCalendarData(computeCalendarData(updated));

    await ApiService.deleteTrade(tradeId);
    showToast(`Trade ${tradeId} ${tradeToDelete ? `(${tradeToDelete.Pair})` : ''} deleted. Recalculated all metrics.`, 'info');
    await loadData();
  };

  const handleBatchDeleteTrades = async (tradeIds: string[]) => {
    const idSet = new Set(tradeIds);
    const updated = trades.filter((t) => !idSet.has(t.Trade_ID));
    // Optimistically update state
    setTrades(updated);
    setStats(computeDashboardStats(updated));
    setCalendarData(computeCalendarData(updated));

    await ApiService.batchDeleteTrades(tradeIds);
    showToast(`Deleted ${tradeIds.length} trade executions. Recalculated all metrics.`, 'info');
    await loadData();
  };

  const handleClearAllTrades = async () => {
    setTrades([]);
    setStats(computeDashboardStats([]));
    setCalendarData(computeCalendarData([]));

    await ApiService.clearAllTrades();
    showToast('All trade execution logs cleared. Journal reset to clean slate.', 'info');
    await loadData();
  };

  // Playbook Handlers
  const handleAddPlaybookSetup = async (setupData: Omit<PlaybookSetup, 'Setup_ID'>) => {
    const created = await ApiService.addPlaybookSetup(setupData);
    showToast(`Playbook setup "${created.Setup_Name}" added.`);
    await loadData();
  };

  const handleUpdatePlaybookSetup = async (setup: PlaybookSetup) => {
    const updated = playbook.map((s) => (s.Setup_ID === setup.Setup_ID ? setup : s));
    setPlaybook(updated);
    await ApiService.editPlaybookSetup(setup);
    showToast(`Playbook setup "${setup.Setup_Name}" updated.`);
    await loadData();
  };

  const handleDeletePlaybookSetup = async (setupId: string) => {
    const target = playbook.find((s) => s.Setup_ID === setupId);
    const updated = playbook.filter((s) => s.Setup_ID !== setupId);
    setPlaybook(updated);
    await ApiService.deletePlaybookSetup(setupId);
    showToast(`Setup model "${target?.Setup_Name || setupId}" removed from Playbook.`, 'info');
    await loadData();
  };

  // Reset Demo Data
  const handleResetDemoData = async () => {
    ApiService.resetToDemoData();
    showToast('Database reset to institutional sample data.');
    await loadData();
  };

  const isRemoteGas = ApiService.isRemoteEnabled();

  return (
    <div className="flex min-h-screen bg-[#0F172A] text-slate-100 font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Persistent Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewTradeModal={() => handleOpenNewTrade()}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isRemoteGas={isRemoteGas}
        tradeCount={trades.length}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          stats={currentStats}
          onRefresh={loadData}
          isLoading={isLoading}
          selectedPair={selectedPair}
          setSelectedPair={setSelectedPair}
          availablePairs={availablePairs}
        />

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto pb-16">
          {/* Active View Rendering */}
          {activeTab === 'dashboard' && (
            <DashboardView
              stats={currentStats}
              trades={filteredTrades}
              calendarData={currentCalendarData}
              playbook={playbook}
              setActiveTab={setActiveTab}
              onOpenTradeModal={handleOpenEditTrade}
              onDeleteTrade={handleDeleteTrade}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              calendarData={currentCalendarData}
              trades={filteredTrades}
              onOpenTradeModal={handleOpenEditTrade}
              onLogTradeWithDate={handleOpenNewTrade}
              onDeleteTrade={handleDeleteTrade}
            />
          )}

          {activeTab === 'playbook' && (
            <PlaybookView
              playbook={playbook}
              onAddSetup={handleAddPlaybookSetup}
              onUpdateSetup={handleUpdatePlaybookSetup}
              onDeleteSetup={handleDeletePlaybookSetup}
            />
          )}

          {activeTab === 'trades' && (
            <TradesView
              trades={trades}
              playbook={playbook}
              onOpenTradeModal={handleOpenEditTrade}
              onDeleteTrade={handleDeleteTrade}
              onBatchDeleteTrades={handleBatchDeleteTrades}
              onClearAllTrades={handleClearAllTrades}
            />
          )}
        </main>
      </div>

      {/* Background Database Settings Modal */}
      {isSettingsOpen && (
        <div 
          onClick={() => setIsSettingsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full my-8 cursor-default"
          >
            <GASConnectorView
              onRefreshAllData={loadData}
              onResetDemoData={handleResetDemoData}
              onClose={() => setIsSettingsOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Add / Edit Trade Modal */}
      {isTradeModalOpen && (
        <TradeModal
          trade={tradeToEdit}
          initialDate={initialDateForTrade}
          playbook={playbook}
          onClose={() => setIsTradeModalOpen(false)}
          onSave={handleSaveTrade}
          onDelete={handleDeleteTrade}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-200">
          <div
            className={`px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2 text-xs font-semibold backdrop-blur-md ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300'
                : toastMessage.type === 'error'
                ? 'bg-red-950/90 border-red-500/40 text-red-300'
                : 'bg-slate-900/90 border-slate-700 text-slate-200'
            }`}
          >
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
