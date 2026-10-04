/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Board, UserPresence, Role } from '../../types/index';
import {
  ArrowLeft,
  Share2,
  Download,
  Sparkles,
  Users,
  Shield,
  Edit2,
  Check,
  Layers,
  Wand2
} from 'lucide-react';

interface TopNavbarProps {
  board: Board;
  userRole?: Role;
  presenceList: UserPresence[];
  onBack: () => void;
  onUpdateTitle: (title: string) => void;
  onOpenShare: () => void;
  onOpenExport: () => void;
  onOpenAI: (initialTab?: 'brainstorm' | 'flowchart' | 'chart' | 'edit' | 'summary') => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  board,
  userRole,
  presenceList,
  onBack,
  onUpdateTitle,
  onOpenShare,
  onOpenExport,
  onOpenAI
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleText, setTitleText] = useState(board.title);

  const handleTitleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (titleText.trim() && titleText !== board.title) {
      onUpdateTitle(titleText.trim());
    }
    setIsEditingTitle(false);
  };

  return (
    <header className="fixed top-4 left-4 right-4 z-40 flex items-center justify-between gap-4 pointer-events-none">
      {/* Left Group: Back Button & Editable Title */}
      <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 pl-2 shadow-lg pointer-events-auto">
        <button
          onClick={onBack}
          className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          title="Back to Dashboard"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />

        {isEditingTitle ? (
          <form onSubmit={handleTitleSubmit} className="flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              className="px-2 py-1 bg-slate-100 dark:bg-slate-800 border border-indigo-500 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-lg"
            >
              <Check className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div
            onClick={() => setIsEditingTitle(true)}
            className="flex items-center gap-1.5 px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer group transition"
          >
            <span className="text-xs font-extrabold text-slate-900 dark:text-white tracking-tight max-w-[200px] sm:max-w-[320px] truncate">
              {board.title}
            </span>
            <Edit2 className="w-3 h-3 text-slate-400 group-hover:text-indigo-500 transition-colors" />
          </div>
        )}

        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold uppercase tracking-wider ml-1">
          <Shield className="w-3 h-3" />
          {userRole || 'OWNER'}
        </span>
      </div>

      {/* Center AI Brainstorm Action Trigger */}
      <div className="hidden lg:flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-lg pointer-events-auto">
        <button
          onClick={() => onOpenAI('brainstorm')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold text-xs rounded-xl shadow-md transition"
        >
          <Sparkles className="w-3.5 h-3.5" /> AI Brainstorm
        </button>

        <button
          onClick={() => onOpenAI('flowchart')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-xs rounded-xl shadow-md transition"
        >
          <Wand2 className="w-3.5 h-3.5" /> AI Flowchart
        </button>

        <button
          onClick={() => onOpenAI('summary')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl transition"
        >
          <Layers className="w-3.5 h-3.5 text-indigo-500" /> AI Insights
        </button>
      </div>

      {/* Right Group: Presence, Share, Export */}
      <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-lg pointer-events-auto">
        {/* Presence Avatars */}
        <div className="flex items-center -space-x-2 mr-1">
          {presenceList.slice(0, 4).map((p) => (
            <div
              key={p.userId}
              className="relative w-7 h-7 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold text-white shadow-sm"
              style={{ backgroundColor: p.color || '#ec4899' }}
              title={p.userName}
            >
              {p.userName.slice(0, 1)}
            </div>
          ))}
          {presenceList.length > 4 && (
            <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">
              +{presenceList.length - 4}
            </div>
          )}
        </div>

        <button
          onClick={onOpenShare}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition"
        >
          <Share2 className="w-3.5 h-3.5" /> Share
        </button>

        <button
          onClick={onOpenExport}
          className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          title="Export PNG / SVG"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
