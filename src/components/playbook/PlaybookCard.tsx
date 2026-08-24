import React, { useState } from 'react';
import { PlaybookSetup, RuleItem } from '../../types/journal';
import { 
  CheckCircle2, 
  Circle, 
  AlertTriangle, 
  Image as ImageIcon, 
  Calendar, 
  Clock, 
  TrendingUp,
  Tag,
  Edit3,
  Trash2
} from 'lucide-react';

interface PlaybookCardProps {
  setup: PlaybookSetup;
  onViewScreenshot: (url: string, name: string) => void;
  onToggleRule: (setupId: string, ruleId: string) => void;
  onEdit?: (setup: PlaybookSetup) => void;
  onDelete?: (setupId: string) => void;
}

export const PlaybookCard: React.FC<PlaybookCardProps> = ({
  setup,
  onViewScreenshot,
  onToggleRule,
  onEdit,
  onDelete,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const getGradeStyle = (grade: string) => {
    switch (grade) {
      case 'A':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      case 'B':
        return 'bg-teal-500/20 text-teal-300 border-teal-500/40';
      case 'C':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      default:
        return 'bg-red-500/20 text-red-400 border-red-500/40';
    }
  };

  const passedRulesCount = setup.Rules_Checklist.filter((r) => r.passed).length;
  const totalRules = setup.Rules_Checklist.length;
  const compliancePct = totalRules > 0 ? Math.round((passedRulesCount / totalRules) * 100) : 100;

  return (
    <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between group shadow-lg relative">
      <div>
        {/* Top Badges & Action Controls */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-[11px] text-slate-400 font-semibold">{setup.Setup_ID}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                {setup.Pair}
              </span>
              {setup.Timeframe && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800/80 text-teal-400 border border-teal-500/20 font-mono">
                  {setup.Timeframe}
                </span>
              )}
            </div>
            <h3 className="font-bold text-white text-base leading-tight group-hover:text-emerald-400 transition-colors">
              {setup.Setup_Name}
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg border ${getGradeStyle(
                setup.Execution_Grade
              )}`}
            >
              Grade {setup.Execution_Grade}
            </span>

            {onEdit && (
              <button
                onClick={() => onEdit(setup)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                title="Edit setup model"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}

            {onDelete && (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/30 transition-colors cursor-pointer"
                title="Remove setup"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Screenshot Thumbnail */}
        {setup.Screenshot_Drive_URL ? (
          <div
            onClick={() => onViewScreenshot(setup.Screenshot_Drive_URL, setup.Setup_Name)}
            className="relative h-36 rounded-xl overflow-hidden mb-4 border border-slate-800 bg-slate-950/80 cursor-pointer group/img"
          >
            <img
              src={setup.Screenshot_Drive_URL}
              alt={setup.Setup_Name}
              className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300 opacity-90 group-hover/img:opacity-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent flex items-end p-2.5">
              <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1.5 bg-slate-900/80 px-2 py-0.5 rounded-md backdrop-blur-sm border border-slate-700">
                <ImageIcon className="w-3.5 h-3.5 text-emerald-400" /> Click to Inspect Chart
              </span>
            </div>
          </div>
        ) : (
          <div className="h-20 rounded-xl border border-dashed border-slate-800 bg-slate-900/30 flex items-center justify-center text-slate-400 text-xs mb-4">
            <ImageIcon className="w-4 h-4 mr-2" /> No Chart Attached
          </div>
        )}

        {/* Rules Checklist */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-300 uppercase tracking-wide text-[11px]">
              Rules Verification ({passedRulesCount}/{totalRules})
            </span>
            <span
              className={`font-mono text-[11px] font-bold ${
                compliancePct === 100 ? 'text-emerald-400' : compliancePct >= 75 ? 'text-teal-300' : 'text-amber-400'
              }`}
            >
              {compliancePct}% Met
            </span>
          </div>

          <div className="space-y-1.5 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/80">
            {setup.Rules_Checklist.map((rule) => (
              <div
                key={rule.id}
                onClick={() => onToggleRule(setup.Setup_ID, rule.id)}
                className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer select-none hover:text-white transition-colors"
              >
                {rule.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                )}
                <span className={`text-[12px] leading-snug ${rule.passed ? 'text-slate-200' : 'text-slate-400'}`}>
                  {rule.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Mistakes Made Tags */}
        {setup.Mistakes_Made && setup.Mistakes_Made.length > 0 && (
          <div className="mb-4">
            <span className="text-[11px] text-slate-400 font-semibold mb-1.5 uppercase flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Execution Friction / Mistakes
            </span>
            <div className="flex flex-wrap gap-1.5">
              {setup.Mistakes_Made.map((mistake, idx) => (
                <span
                  key={idx}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-red-500/10 text-red-300 border border-red-500/20 font-medium"
                >
                  {mistake}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {setup.Notes && (
          <p className="text-xs text-slate-400 italic bg-slate-900/50 p-2.5 rounded-xl border border-slate-800/60 mb-4">
            "{setup.Notes}"
          </p>
        )}
      </div>

      {/* Footer Info */}
      <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1 font-mono">
          <Calendar className="w-3 h-3 text-slate-400" /> {setup.Date}
        </span>
        {setup.Win_Rate_Estimate && (
          <span className="font-mono text-emerald-400 font-bold">
            ~{setup.Win_Rate_Estimate}% Historical Edge
          </span>
        )}
      </div>

      {/* Inline Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="absolute inset-0 z-20 bg-slate-950/95 backdrop-blur-sm rounded-2xl p-5 flex flex-col justify-center items-center text-center space-y-3 animate-in fade-in duration-150 border border-red-500/40">
          <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">Delete "{setup.Setup_Name}"?</h4>
            <p className="text-xs text-slate-400 mt-1">This setup model will be removed from your Playbook.</p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setShowDeleteConfirm(false);
                if (onDelete) onDelete(setup.Setup_ID);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold shadow-lg shadow-red-500/20 transition-all cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
