import React, { useState } from 'react';
import { PlaybookSetup } from '../../types/journal';
import { PlaybookCard } from './PlaybookCard';
import { AddPlaybookModal } from './AddPlaybookModal';
import { ScreenshotModal } from './ScreenshotModal';
import { 
  Plus, 
  Search, 
  BookOpenCheck, 
  AlertTriangle 
} from 'lucide-react';

interface PlaybookViewProps {
  playbook: PlaybookSetup[];
  onAddSetup: (setup: Omit<PlaybookSetup, 'Setup_ID'>) => void;
  onUpdateSetup: (setup: PlaybookSetup) => void;
  onDeleteSetup?: (setupId: string) => void;
}

export const PlaybookView: React.FC<PlaybookViewProps> = ({
  playbook,
  onAddSetup,
  onUpdateSetup,
  onDeleteSetup,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSetup, setEditingSetup] = useState<PlaybookSetup | null>(null);
  const [activeScreenshot, setActiveScreenshot] = useState<{ url: string; name: string } | null>(null);

  // Toggle rule pass/fail
  const handleToggleRule = (setupId: string, ruleId: string) => {
    const target = playbook.find((s) => s.Setup_ID === setupId);
    if (!target) return;

    const updatedRules = target.Rules_Checklist.map((r) =>
      r.id === ruleId ? { ...r, passed: !r.passed } : r
    );

    onUpdateSetup({
      ...target,
      Rules_Checklist: updatedRules,
    });
  };

  const handleSaveModal = (data: Omit<PlaybookSetup, 'Setup_ID'> & { Setup_ID?: string }) => {
    if (data.Setup_ID) {
      // Editing existing setup
      onUpdateSetup(data as PlaybookSetup);
    } else {
      // Creating new setup
      onAddSetup(data);
    }
    setIsAddModalOpen(false);
    setEditingSetup(null);
  };

  const filteredPlaybook = playbook.filter((item) => {
    const matchesSearch =
      item.Setup_Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.Pair.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.Notes.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGrade = gradeFilter === 'ALL' || item.Execution_Grade === gradeFilter;

    return matchesSearch && matchesGrade;
  });

  return (
    <div id="playbook-view" className="space-y-6">
      {/* Top Header & Actions */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Trading Setup Playbook</h2>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {playbook.length} Models
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Systematic trade model archive with rule checklists, execution grades & chart screenshots
          </p>
        </div>

        <button
          id="btn-create-playbook-setup"
          onClick={() => {
            setEditingSetup(null);
            setIsAddModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/15 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          <span>+ Add Setup Model</span>
        </button>
      </div>

      {/* Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search setup model or pair..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-400">Execution Grade:</span>
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            {['ALL', 'A', 'B', 'C'].map((g) => (
              <button
                key={g}
                onClick={() => setGradeFilter(g)}
                className={`px-3 py-1 rounded-lg font-mono font-semibold transition-colors cursor-pointer ${
                  gradeFilter === g
                    ? 'bg-slate-800 text-emerald-400 shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {g === 'ALL' ? 'All' : `Grade ${g}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Playbook Cards Grid */}
      {filteredPlaybook.length === 0 ? (
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-12 text-center">
          <BookOpenCheck className="w-12 h-12 text-slate-600 mx-auto mb-3 animate-pulse" />
          <h3 className="text-base font-bold text-white">No setups found</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Try adjusting your search filter or add your first systematic playbook model.
          </p>
          <button
            onClick={() => {
              setEditingSetup(null);
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Create New Setup
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredPlaybook.map((setup) => (
            <PlaybookCard
              key={setup.Setup_ID}
              setup={setup}
              onViewScreenshot={(url, name) => setActiveScreenshot({ url, name })}
              onToggleRule={handleToggleRule}
              onEdit={(s) => {
                setEditingSetup(s);
                setIsAddModalOpen(true);
              }}
              onDelete={onDeleteSetup}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Setup Modal */}
      {isAddModalOpen && (
        <AddPlaybookModal
          initialSetup={editingSetup}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingSetup(null);
          }}
          onSave={handleSaveModal}
          onDelete={onDeleteSetup}
        />
      )}

      {/* Screenshot Lightbox Modal */}
      {activeScreenshot && (
        <ScreenshotModal
          imageUrl={activeScreenshot.url}
          setupName={activeScreenshot.name}
          onClose={() => setActiveScreenshot(null)}
        />
      )}
    </div>
  );
};
