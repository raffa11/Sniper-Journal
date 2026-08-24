import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  id: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'emerald' | 'red' | 'cyan' | 'amber' | 'neutral';
  badge?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  id,
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'neutral',
  badge,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'emerald':
        return {
          iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          valueText: 'text-emerald-400',
          glow: 'group-hover:border-emerald-500/40',
        };
      case 'red':
        return {
          iconBg: 'bg-red-500/10 text-red-400 border-red-500/20',
          valueText: 'text-red-400',
          glow: 'group-hover:border-red-500/40',
        };
      case 'cyan':
        return {
          iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          valueText: 'text-cyan-400',
          glow: 'group-hover:border-cyan-500/40',
        };
      case 'amber':
        return {
          iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          valueText: 'text-amber-400',
          glow: 'group-hover:border-amber-500/40',
        };
      default:
        return {
          iconBg: 'bg-slate-800 text-slate-300 border-slate-700',
          valueText: 'text-white',
          glow: 'group-hover:border-slate-700',
        };
    }
  };

  const colors = getColors();

  return (
    <div
      id={id}
      className={`group bg-[#131B2E] border border-slate-800 rounded-2xl p-4.5 transition-all duration-200 hover:shadow-xl hover:shadow-black/40 ${colors.glow} flex flex-col justify-between`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase">{title}</span>
        <div className="flex items-center gap-1.5">
          {badge && (
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
              {badge}
            </span>
          )}
          <div className={`p-2 rounded-xl border ${colors.iconBg}`}>
            <Icon className="w-4 h-4" />
          </div>
        </div>
      </div>

      <div>
        <div className={`font-mono text-2xl font-extrabold tracking-tight ${colors.valueText}`}>
          {value}
        </div>
        {subtitle && (
          <p className="text-[12px] text-slate-400 mt-1 font-medium">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
