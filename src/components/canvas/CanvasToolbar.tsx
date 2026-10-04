/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ToolType } from '../../types/index';
import {
  MousePointer,
  Hand,
  Square,
  Circle as CircleIcon,
  Diamond as DiamondIcon,
  Triangle as TriangleIcon,
  Type,
  StickyNote,
  Minus,
  ArrowUpRight,
  Pencil,
  Eraser,
  Image as ImageIcon,
  BarChart3,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Trash2,
  Copy,
  Wand2
} from 'lucide-react';

interface CanvasToolbarProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  strokeColor: string;
  onStrokeColorChange: (color: string) => void;
  fillColor: string;
  onFillColorChange: (color: string) => void;
  strokeWidth: number;
  onStrokeWidthChange: (width: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  selectedCount: number;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onOpenAI: (tab: 'brainstorm' | 'flowchart' | 'chart' | 'edit' | 'summary') => void;
  onTriggerImageUpload: () => void;
}

export const CanvasToolbar: React.FC<CanvasToolbarProps> = ({
  activeTool,
  onSelectTool,
  strokeColor,
  onStrokeColorChange,
  fillColor,
  onFillColorChange,
  strokeWidth,
  onStrokeWidthChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  selectedCount,
  onDeleteSelected,
  onDuplicateSelected,
  onOpenAI,
  onTriggerImageUpload
}) => {
  const tools = [
    { id: 'select' as ToolType, label: 'Select (V)', icon: MousePointer },
    { id: 'pan' as ToolType, label: 'Pan Hand (H)', icon: Hand },
    { id: 'rectangle' as ToolType, label: 'Rectangle (R)', icon: Square },
    { id: 'circle' as ToolType, label: 'Circle (C)', icon: CircleIcon },
    { id: 'diamond' as ToolType, label: 'Diamond (D)', icon: DiamondIcon },
    { id: 'triangle' as ToolType, label: 'Triangle (T)', icon: TriangleIcon },
    { id: 'sticky' as ToolType, label: 'Sticky Note (S)', icon: StickyNote },
    { id: 'text' as ToolType, label: 'Text (X)', icon: Type },
    { id: 'line' as ToolType, label: 'Line (L)', icon: Minus },
    { id: 'arrow' as ToolType, label: 'Arrow (A)', icon: ArrowUpRight },
    { id: 'draw' as ToolType, label: 'Freehand Draw (P)', icon: Pencil },
    { id: 'eraser' as ToolType, label: 'Eraser (E)', icon: Eraser },
    { id: 'chart' as ToolType, label: 'Chart Diagram', icon: BarChart3 }
  ];

  const colors = [
    '#0f172a',
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#8b5cf6',
    '#ec4899',
    '#ffffff',
    '#fef9c3',
    '#dbeafe',
    '#dcfce7'
  ];

  return (
    <>
      {/* Primary Floating Tool Palette - Bottom Center */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-2xl pointer-events-auto">
        <div className="flex items-center gap-1 border-r border-slate-200 dark:border-slate-800 pr-1.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-xl transition hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-xl transition hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Tools Palette */}
        <div className="flex items-center gap-1">
          {tools.map((t) => {
            const Icon = t.icon;
            const isActive = activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTool(t.id)}
                className={`p-2.5 rounded-xl transition relative group ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title={t.label}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          <button
            onClick={onTriggerImageUpload}
            className="p-2.5 rounded-xl transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Upload Image"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
        </div>

        {/* AI Action Quick Trigger */}
        <div className="border-l border-slate-200 dark:border-slate-800 pl-1.5 flex items-center gap-1">
          <button
            onClick={() => onOpenAI('brainstorm')}
            className="p-2.5 bg-gradient-to-tr from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-xl shadow-md transition flex items-center gap-1 text-xs font-bold"
            title="AI Brainstorming Assistant"
          >
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual Color & Property Bar (When elements selected or tools active) */}
      <div className="fixed top-20 left-4 z-30 flex flex-col gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 shadow-xl pointer-events-auto max-w-[220px]">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Stroke Color</div>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {colors.slice(0, 8).map((c) => (
            <button
              key={`stroke-${c}`}
              onClick={() => onStrokeColorChange(c)}
              className={`w-5 h-5 rounded-full border transition ${
                strokeColor === c ? 'ring-2 ring-indigo-500 scale-110' : 'border-slate-300 dark:border-slate-700'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Fill Color</div>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {colors.map((c) => (
            <button
              key={`fill-${c}`}
              onClick={() => onFillColorChange(c)}
              className={`w-5 h-5 rounded-full border transition ${
                fillColor === c ? 'ring-2 ring-indigo-500 scale-110' : 'border-slate-300 dark:border-slate-700'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        {selectedCount > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1">
            <button
              onClick={onDuplicateSelected}
              className="p-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition flex items-center gap-1"
              title="Duplicate"
            >
              <Copy className="w-3.5 h-3.5" /> Dup
            </button>
            <button
              onClick={() => onOpenAI('edit')}
              className="p-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition flex items-center gap-1"
              title="AI Edit Selection"
            >
              <Wand2 className="w-3.5 h-3.5" /> AI Edit
            </button>
            <button
              onClick={onDeleteSelected}
              className="p-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Right Zoom Controls */}
      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-xl pointer-events-auto">
        <button
          onClick={onZoomOut}
          className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={onZoomReset}
          className="px-2 py-1 text-xs font-extrabold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
          title="Reset Zoom"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          onClick={onZoomIn}
          className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>
    </>
  );
};
