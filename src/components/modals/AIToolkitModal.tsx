/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BoardElement, AIResult } from '../../types/index';
import { api } from '../../services/api';
import {
  Sparkles,
  Wand2,
  BarChart3,
  Layers,
  Edit3,
  X,
  ArrowRight,
  Check,
  Bot,
  Lightbulb,
  GitPullRequest
} from 'lucide-react';

interface AIToolkitModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'brainstorm' | 'flowchart' | 'chart' | 'edit' | 'summary';
  selectedElements: BoardElement[];
  boardElements: BoardElement[];
  onApplyBrainstorm: (notes: { text: string; color?: string; category?: string }[]) => void;
  onApplyFlowchart: (nodes: any[], edges: any[]) => void;
  onApplyChart: (config: any) => void;
  onApplyEditSelection: (newText: string) => void;
}

export const AIToolkitModal: React.FC<AIToolkitModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'brainstorm',
  selectedElements,
  boardElements,
  onApplyBrainstorm,
  onApplyFlowchart,
  onApplyChart,
  onApplyEditSelection
}) => {
  const [activeTab, setActiveTab] = useState<'brainstorm' | 'flowchart' | 'chart' | 'edit' | 'summary'>(initialTab);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIResult | null>(null);

  if (!isOpen) return null;

  const selectedText = selectedElements
    .map((e) => e.text)
    .filter(Boolean)
    .join('\n');

  const handleGenerate = async () => {
    setLoading(true);
    setResult(null);

    try {
      if (activeTab === 'brainstorm') {
        const res = await api.aiBrainstorm(prompt || 'Q4 Product Roadmap & Feature Backlog');
        setResult(res);
      } else if (activeTab === 'flowchart') {
        const res = await api.aiFlowchart(prompt || 'User Authentication and Authorization Flow');
        setResult(res);
      } else if (activeTab === 'chart') {
        const res = await api.aiChart(prompt || 'Quarterly Active Users and Revenue Growth');
        setResult(res);
      } else if (activeTab === 'edit') {
        const res = await api.aiEditSelection(selectedText || 'Sample text to refine', prompt || 'Make concise and professional');
        setResult(res);
      } else if (activeTab === 'summary') {
        const res = await api.aiSummary(boardElements);
        setResult(res);
      }
    } catch (e) {
      alert('AI Generation error');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!result) return;

    if (activeTab === 'brainstorm' && result.stickyNotes) {
      onApplyBrainstorm(result.stickyNotes);
    } else if (activeTab === 'flowchart' && result.nodes) {
      onApplyFlowchart(result.nodes, result.edges || []);
    } else if (activeTab === 'chart' && result.chartConfig) {
      onApplyChart(result.chartConfig);
    } else if (activeTab === 'edit' && result.editedContent) {
      onApplyEditSelection(result.editedContent);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-indigo-900 via-slate-900 to-purple-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold">NexusBoard AI Brain Engine</h3>
              <p className="text-xs text-slate-300">Generative mindmaps, flowcharts, charts & content editing</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-xl text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 pt-2 gap-2 overflow-x-auto">
          {[
            { id: 'brainstorm', label: 'Brainstorm Notes', icon: Lightbulb },
            { id: 'flowchart', label: 'AI Flowchart', icon: GitPullRequest },
            { id: 'chart', label: 'Chart Generator', icon: BarChart3 },
            { id: 'edit', label: 'Edit Selection', icon: Edit3 },
            { id: 'summary', label: 'Board Insights', icon: Layers }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setResult(null);
                }}
                className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border-t-2 border-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {activeTab !== 'summary' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                {activeTab === 'brainstorm'
                  ? 'Brainstorm Prompt'
                  : activeTab === 'flowchart'
                  ? 'Process or Diagram Sequence'
                  : activeTab === 'chart'
                  ? 'Metrics & Data Description'
                  : 'Editing Instruction'}
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  activeTab === 'brainstorm'
                    ? 'e.g. Brainstorm ideas for an AI-powered SaaS product launch...'
                    : activeTab === 'flowchart'
                    ? 'e.g. User Signup -> Email Verification -> Workspace Creation -> Billing'
                    : activeTab === 'chart'
                    ? 'e.g. Bar chart comparing Q1, Q2, Q3, Q4 revenue growth'
                    : 'e.g. Make text more persuasive and add bullet points'
                }
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white resize-none"
              />
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Wand2 className="w-4 h-4" /> {activeTab === 'summary' ? 'Generate Board Summary' : 'Generate with Gemini'}
              </>
            )}
          </button>

          {/* Render Result Preview */}
          {result && (
            <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Generated Preview
              </h4>

              {/* Brainstorm Result */}
              {result.stickyNotes && (
                <div className="grid grid-cols-2 gap-2">
                  {result.stickyNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border text-xs font-semibold"
                      style={{ backgroundColor: note.color || '#fef9c3', borderColor: 'rgba(0,0,0,0.1)' }}
                    >
                      <span className="block text-[10px] text-slate-500 font-bold uppercase mb-1">{note.category}</span>
                      {note.text}
                    </div>
                  ))}
                </div>
              )}

              {/* Flowchart Result */}
              {result.nodes && (
                <div className="space-y-2 text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-200">{result.nodes.length} Flowchart Nodes Created:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.nodes.map((n) => (
                      <span key={n.id} className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg font-semibold">
                        {n.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Chart Result */}
              {result.chartConfig && (
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-900 dark:text-white text-sm mb-2">{result.chartConfig.title}</div>
                  <div className="space-y-1 text-xs">
                    {result.chartConfig.data.map((d, i) => (
                      <div key={i} className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>{d.label}</span>
                        <span className="font-bold">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Edited Content Result */}
              {result.editedContent && (
                <p className="text-sm text-slate-800 dark:text-slate-200 italic leading-relaxed">
                  "{result.editedContent}"
                </p>
              )}

              {/* Summary Result */}
              {result.summary && (
                <div className="space-y-3 text-xs">
                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white mb-1">Key Ideas</h5>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                      {result.summary.keyIdeas.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white mb-1">Decisions</h5>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                      {result.summary.decisions.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {result && activeTab !== 'summary' && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end gap-2">
            <button
              onClick={handleApply}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Apply to Whiteboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
