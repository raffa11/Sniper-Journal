import React from 'react';
import { X, ExternalLink, Download } from 'lucide-react';

interface ScreenshotModalProps {
  imageUrl: string;
  setupName: string;
  onClose: () => void;
}

export const ScreenshotModal: React.FC<ScreenshotModalProps> = ({
  imageUrl,
  setupName,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-[#131B2E] border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div>
            <h3 className="font-bold text-white text-base">{setupName}</h3>
            <span className="text-xs text-slate-400">Setup Execution & Chart Analysis</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Open full resolution"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image Container */}
        <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-950/60">
          <img
            src={imageUrl}
            alt={setupName}
            className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain border border-slate-800 shadow-2xl"
          />
        </div>
      </div>
    </div>
  );
};
