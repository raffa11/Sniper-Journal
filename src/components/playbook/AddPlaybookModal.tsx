import React, { useState } from 'react';
import { PlaybookSetup, RuleItem, ExecutionGrade } from '../../types/journal';
import { X, Plus, Trash2, Upload, AlertTriangle, BookOpen, Layers } from 'lucide-react';
import { ApiService } from '../../services/apiService';

interface AddPlaybookModalProps {
  initialSetup?: PlaybookSetup | null;
  onClose: () => void;
  onSave: (setup: Omit<PlaybookSetup, 'Setup_ID'> & { Setup_ID?: string }) => void;
  onDelete?: (setupId: string) => void;
}

export const AddPlaybookModal: React.FC<AddPlaybookModalProps> = ({
  initialSetup,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEditing = !!initialSetup;

  const [name, setName] = useState(initialSetup?.Setup_Name || '');
  const [pair, setPair] = useState(initialSetup?.Pair || 'EUR/USD');
  const [timeframe, setTimeframe] = useState(initialSetup?.Timeframe || '15m');
  const [grade, setGrade] = useState<ExecutionGrade>(initialSetup?.Execution_Grade || 'A');
  const [date, setDate] = useState(
    initialSetup?.Date || new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState(initialSetup?.Notes || '');
  const [screenshotUrl, setScreenshotUrl] = useState(initialSetup?.Screenshot_Drive_URL || '');
  const [mistakesText, setMistakesText] = useState(
    initialSetup?.Mistakes_Made ? initialSetup.Mistakes_Made.join(', ') : ''
  );
  const [winRateEstimate, setWinRateEstimate] = useState<number>(
    initialSetup?.Win_Rate_Estimate ?? 75
  );
  const [rules, setRules] = useState<RuleItem[]>(
    initialSetup?.Rules_Checklist && initialSetup.Rules_Checklist.length > 0
      ? initialSetup.Rules_Checklist
      : [
          { id: '1', text: 'Higher timeframe key level / liquidity swept', passed: true },
          { id: '2', text: 'Clean structural displacement on entry timeframe', passed: true },
          { id: '3', text: 'Defined risk target with minimum 1:2.0 RR', passed: true },
        ]
  );
  const [newRuleInput, setNewRuleInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleAddRule = () => {
    if (!newRuleInput.trim()) return;
    setRules([
      ...rules,
      { id: Date.now().toString(), text: newRuleInput.trim(), passed: true },
    ]);
    setNewRuleInput('');
  };

  const handleRemoveRule = (id: string) => {
    setRules(rules.filter((r) => r.id !== id));
  };

  const handleToggleRulePassed = (id: string) => {
    setRules(rules.map((r) => (r.id === id ? { ...r, passed: !r.passed } : r)));
  };

  // Image file drop/upload handler
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const driveUrl = await ApiService.uploadScreenshot(base64, file.name, initialSetup?.Setup_ID);
        setScreenshotUrl(driveUrl);
      } catch {
        setScreenshotUrl(base64);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const mistakesArray = mistakesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Omit<PlaybookSetup, 'Setup_ID'> & { Setup_ID?: string } = {
      ...(initialSetup?.Setup_ID ? { Setup_ID: initialSetup.Setup_ID } : {}),
      Setup_Name: name.trim(),
      Pair: pair.trim(),
      Timeframe: timeframe.trim(),
      Execution_Grade: grade,
      Date: date,
      Screenshot_Drive_URL: screenshotUrl.trim(),
      Rules_Checklist: rules,
      Mistakes_Made: mistakesArray,
      Notes: notes.trim(),
      Win_Rate_Estimate: winRateEstimate,
    };

    onSave(payload);
    onClose();
  };

  const handleDelete = () => {
    if (initialSetup && onDelete) {
      onDelete(initialSetup.Setup_ID);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#131B2E] border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-tight">
                {isEditing ? 'Edit Playbook Setup' : 'Create Playbook Setup'}
              </h2>
              {isEditing && (
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
                  {initialSetup?.Setup_ID}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Define your trading edge rules, execution grades & chart screenshots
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
          {/* Name & Instrument */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Setup Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Liquidity Sweep + 5m FVG"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Primary Pair / Instrument
              </label>
              <input
                type="text"
                placeholder="e.g. EUR/USD, NAS100, BTC/USDT"
                value={pair}
                onChange={(e) => setPair(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono font-bold"
              />
            </div>
          </div>

          {/* Timeframe & Grade & Date */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Timeframe
              </label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono cursor-pointer"
              >
                <option value="1m">1 Minute (1m)</option>
                <option value="5m">5 Minute (5m)</option>
                <option value="15m">15 Minute (15m)</option>
                <option value="1h">1 Hour (1h)</option>
                <option value="4h">4 Hour (4h)</option>
                <option value="Daily">Daily (1D)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Execution Grade
              </label>
              <select
                value={grade}
                onChange={(e) => {
                  const newGrade = e.target.value as ExecutionGrade;
                  setGrade(newGrade);
                  if (!isEditing) {
                    setWinRateEstimate(newGrade === 'A' ? 75 : newGrade === 'B' ? 60 : 45);
                  }
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-emerald-400 font-bold focus:outline-none focus:border-emerald-500 font-mono cursor-pointer"
              >
                <option value="A">Grade A (Optimal Setup)</option>
                <option value="B">Grade B (Acceptable)</option>
                <option value="C">Grade C (Sub-optimal)</option>
                <option value="D">Grade D (Error / Forced)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
                Date Added
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* Historical Win Rate Edge Estimate */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase">
                Historical Edge / Estimated Win Rate
              </label>
              <span className="font-mono text-xs font-bold text-emerald-400">
                {winRateEstimate}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={95}
              step={1}
              value={winRateEstimate}
              onChange={(e) => setWinRateEstimate(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          {/* Rules Checklist Builder */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300 uppercase">
                Setup Verification Rules Checklist ({rules.length})
              </label>
              <span className="text-[11px] text-slate-400">Click check to toggle default pass state</span>
            </div>

            <div className="space-y-2 mb-2">
              {rules.map((rule, idx) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/80 border border-slate-800"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={rule.passed}
                      onChange={() => handleToggleRulePassed(rule.id)}
                      className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-800 text-emerald-500 accent-emerald-500 cursor-pointer shrink-0"
                    />
                    <span className="text-xs text-slate-200 truncate">{idx + 1}. {rule.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(rule.id)}
                    className="p-1 text-slate-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    title="Remove rule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add rule requirement (e.g. Volume spike above 20 EMA)..."
                value={newRuleInput}
                onChange={(e) => setNewRuleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" /> Add Rule
              </button>
            </div>
          </div>

          {/* Screenshot Upload or URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
              Chart Screenshot (Drive / Image URL or Upload)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/... or Google Drive URL"
                  value={screenshotUrl}
                  onChange={(e) => setScreenshotUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="relative">
                <label className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 border border-dashed border-slate-700 rounded-xl flex items-center justify-center gap-2 text-xs text-slate-300 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-emerald-400" />
                  <span>{isUploading ? 'Uploading to Drive...' : 'Upload Chart File'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                    disabled={isUploading}
                  />
                </label>
              </div>
            </div>
            {screenshotUrl && (
              <div className="mt-2 p-1.5 rounded-lg border border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <img src={screenshotUrl} alt="Preview" className="h-12 w-20 rounded object-cover border border-slate-800" />
                  <span className="text-[11px] text-slate-400 font-mono truncate max-w-xs">{screenshotUrl}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setScreenshotUrl('')}
                  className="text-slate-500 hover:text-red-400 text-xs p-1 cursor-pointer"
                  title="Remove screenshot"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Mistakes Made Tags */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
              Common Execution Mistakes (comma separated)
            </label>
            <input
              type="text"
              placeholder="e.g. FOMO early entry, Moving SL early, Over-leveraging"
              value={mistakesText}
              onChange={(e) => setMistakesText(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">
              Setup Notes & Tactical Context
            </label>
            <textarea
              rows={2}
              placeholder="Session notes, high probability confluence factors..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Actions Footer */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
            {isEditing && onDelete ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Setup</span>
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
                {isEditing ? 'Save Changes' : 'Save to Playbook'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && initialSetup && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#131B2E] border border-red-500/40 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Remove Setup Model?</h3>
                <p className="text-xs text-slate-400">{initialSetup.Setup_ID} • {initialSetup.Setup_Name}</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              Are you sure you want to delete <strong className="text-white">"{initialSetup.Setup_Name}"</strong> from your Playbook? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
