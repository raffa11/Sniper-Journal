import React from 'react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  BookOpenCheck, 
  ListOrdered, 
  Layers, 
  Crosshair, 
  PlusCircle,
  Database,
  CloudCheck,
  CheckCircle2,
  HardDrive
} from 'lucide-react';
import { ActiveTab } from '../../types/journal';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenNewTradeModal: () => void;
  onOpenSettings: () => void;
  isRemoteGas: boolean;
  tradeCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewTradeModal,
  onOpenSettings,
  isRemoteGas,
  tradeCount,
}) => {
  const navItems = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Performance',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'calendar' as ActiveTab,
      label: 'Calendar Heatmap',
      icon: CalendarDays,
      badge: null,
    },
    {
      id: 'playbook' as ActiveTab,
      label: 'Setup Playbook',
      icon: BookOpenCheck,
      badge: null,
    },
    {
      id: 'trades' as ActiveTab,
      label: 'Execution',
      icon: ListOrdered,
      badge: tradeCount > 0 ? `${tradeCount}` : null,
    },
  ];

  return (
    <aside 
      id="sniper-sidebar" 
      className="w-64 bg-[#0B1120] border-r border-slate-800 flex flex-col justify-between select-none shrink-0 h-screen sticky top-0"
    >
      {/* Brand & Top Header */}
      <div>
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-teal-500/5 border border-emerald-500/30 flex items-center justify-center shadow-lg shadow-emerald-950/40">
              <Crosshair className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-white text-lg">Sniper</span>
                <span className="font-semibold text-emerald-400 text-lg">Journal</span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono font-medium">Institutional Grade Journal</p>
            </div>
          </div>
        </div>

        {/* Quick Log Button */}
        <div className="px-4 pt-5 pb-2">
          <button
            id="btn-quick-log-trade"
            onClick={onOpenNewTradeModal}
            className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/15 transition-all transform active:scale-98 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-slate-950" />
            <span>+ Execution</span>
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-slate-800/90 text-emerald-400 shadow-sm border border-slate-700/60 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      isActive ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Background Sync Status */}
      <div className="p-4 border-t border-slate-800/80 bg-[#070D18]">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
            <span className={`w-2 h-2 rounded-full ${isRemoteGas ? 'bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            Sync Engine:
          </span>
          <span className={`font-mono text-[11px] font-semibold ${isRemoteGas ? 'text-emerald-400' : 'text-amber-400'}`}>
            {isRemoteGas ? 'Google Sheets' : 'Local Storage'}
          </span>
        </div>
        <button
          onClick={onOpenSettings}
          className="w-full text-[11px] py-1.5 px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 hover:text-white text-slate-400 border border-slate-700/80 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Database className="w-3 h-3 text-slate-400" />
          <span>Background Database Settings</span>
        </button>
      </div>
    </aside>
  );
};
