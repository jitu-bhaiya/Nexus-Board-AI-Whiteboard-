/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Board, User } from '../../types/index';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Plus,
  Search,
  Layout,
  Copy,
  Trash2,
  Edit2,
  Users,
  Sparkles,
  ArrowRight,
  LogOut,
  FolderPlus,
  Compass,
  Clock,
  Shield,
  Layers,
  BarChart3,
  GitPullRequest,
  Wand2
} from 'lucide-react';

interface DashboardProps {
  onSelectBoard: (boardId: string) => void;
  onOpenAuth: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectBoard, onOpenAuth }) => {
  const { user, logout } = useAuth();
  const [boards, setBoards] = useState<Board[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [creatingTemplate, setCreatingTemplate] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingBoard, setEditingBoard] = useState<Board | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const fetchBoards = async () => {
    try {
      setLoading(true);
      const data = await api.getBoards();
      setBoards(data);
    } catch (e) {
      console.error('Failed to load boards:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchBoards();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const created = await api.createBoard(newTitle, newDesc);
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      onSelectBoard(created.id);
    } catch (e) {
      alert('Error creating board');
    }
  };

  const handleDuplicate = async (e: React.MouseEvent, board: Board) => {
    e.stopPropagation();
    try {
      const dup = await api.duplicateBoard(board.id, `Copy of ${board.title}`);
      await fetchBoards();
    } catch (e) {
      alert('Error duplicating board');
    }
  };

  const handleDelete = async (e: React.MouseEvent, boardId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this board?')) return;
    try {
      await api.deleteBoard(boardId);
      await fetchBoards();
    } catch (e) {
      alert('Error deleting board');
    }
  };

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBoard || !editTitle.trim()) return;
    try {
      await api.updateBoard(editingBoard.id, { title: editTitle });
      setEditingBoard(null);
      await fetchBoards();
    } catch (e) {
      alert('Error renaming board');
    }
  };

  const createTemplateBoard = async (templateType: 'architecture' | 'brainstorm' | 'flowchart' | 'chart') => {
    if (!user) {
      onOpenAuth();
      return;
    }

    setCreatingTemplate(templateType);

    const templates = {
      architecture: {
        title: 'Cloud SaaS System Architecture',
        desc: 'React SPA, Express API Gateway, Microservices, and AI Flow',
        prompt: 'System architecture diagram with Frontend, Express API Gateway, Auth Middleware, Database, and Gemini Engine'
      },
      brainstorm: {
        title: 'Q4 Product Roadmap & AI Features',
        desc: 'Feature ideation, UX refinements, and engineering backlog',
        prompt: 'Brainstorm core product features for an AI whiteboard app including real-time sync, smart flowcharts, and AI text styling'
      },
      flowchart: {
        title: 'User Onboarding & Checkout Flow',
        desc: 'Step-by-step user acquisition & payment sequence',
        prompt: 'User registration, email verification, team workspace invitation, and payment checkout flow'
      },
      chart: {
        title: 'Q3 & Q4 Growth Performance Metrics',
        desc: 'Active users, canvas rendering latency, and team conversion rates',
        prompt: 'Monthly active user growth trends for Q3 and Q4'
      }
    };

    const tmpl = templates[templateType];
    try {
      const newBoard = await api.createBoard(tmpl.title, tmpl.desc);

      // Pre-seed elements based on template type
      if (templateType === 'brainstorm') {
        const aiRes = await api.aiBrainstorm(tmpl.prompt);
        if (aiRes.stickyNotes) {
          const els = aiRes.stickyNotes.map((note, idx) => ({
            id: `el_${crypto.randomUUID()}`,
            boardId: newBoard.id,
            type: 'sticky' as const,
            x: 100 + (idx % 3) * 230,
            y: 120 + Math.floor(idx / 3) * 200,
            width: 210,
            height: 180,
            rotation: (Math.random() - 0.5) * 4,
            stroke: '#fde047',
            fill: note.color || '#fef9c3',
            strokeWidth: 1,
            opacity: 1,
            text: `[${note.category || 'Idea'}]\n${note.text}`,
            fontSize: 14,
            stickyColor: note.color || '#fef9c3',
            zIndex: idx + 1,
            createdBy: user.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }));
          await api.saveElements(newBoard.id, els);
        }
      } else if (templateType === 'flowchart' || templateType === 'architecture') {
        const aiRes = await api.aiFlowchart(tmpl.prompt);
        if (aiRes.nodes) {
          const els = aiRes.nodes.map((node, idx) => ({
            id: `el_${crypto.randomUUID()}`,
            boardId: newBoard.id,
            type: node.type === 'decision' ? ('diamond' as const) : ('rectangle' as const),
            x: node.x || 100 + idx * 220,
            y: node.y || 160,
            width: node.type === 'decision' ? 160 : 200,
            height: node.type === 'decision' ? 120 : 100,
            rotation: 0,
            stroke: '#6366f1',
            fill: '#e0e7ff',
            strokeWidth: 2,
            opacity: 1,
            text: node.label,
            fontSize: 14,
            zIndex: idx + 1,
            createdBy: user.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }));
          await api.saveElements(newBoard.id, els);
        }
      } else if (templateType === 'chart') {
        const aiRes = await api.aiChart(tmpl.prompt);
        if (aiRes.chartConfig) {
          const chartEl = {
            id: `el_${crypto.randomUUID()}`,
            boardId: newBoard.id,
            type: 'chart' as const,
            x: 120,
            y: 120,
            width: 460,
            height: 300,
            rotation: 0,
            stroke: '#3b82f6',
            fill: '#ffffff',
            strokeWidth: 2,
            opacity: 1,
            chartConfig: aiRes.chartConfig,
            zIndex: 1,
            createdBy: user.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          await api.saveElements(newBoard.id, [chartEl]);
        }
      }

      onSelectBoard(newBoard.id);
    } catch (e) {
      alert('Failed to generate template board');
    } finally {
      setCreatingTemplate(null);
    }
  };

  const filteredBoards = boards.filter(
    (b) =>
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.description && b.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-indigo-500/20">
            N
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-700 dark:from-white dark:via-slate-100 dark:to-indigo-300 bg-clip-text text-transparent">
              NexusBoard AI
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Full-Stack Collaborative Whiteboard SaaS</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-full border border-slate-200 dark:border-slate-700">
                <img
                  src={user.avatarUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex'}
                  alt={user.name}
                  className="w-7 h-7 rounded-full object-cover border border-indigo-400"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{user.name}</span>
              </div>
              <button
                onClick={logout}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-xl transition"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold text-xs rounded-xl transition shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
            >
              Sign In / Try Demo
            </button>
          )}
        </div>
      </header>

      {/* Main Dashboard Body */}
      <main className="max-w-7xl mx-auto w-full px-6 py-8 flex-1 flex flex-col gap-8">
        {/* Hero & Quick Starters */}
        <section className="bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-950 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden border border-indigo-500/20">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.15),transparent_70%)] pointer-events-none" />
          
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              Powered by Gemini 3.8 Flash & Socket.IO
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Infinite Whiteboard Canvas with AI Brainstorming
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              Create vector mindmaps, flowcharts, charts, and sticky notes in real time. Brainstorm ideas, convert text prompts to diagrams, and collaborate live with your team.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => (user ? setIsCreateOpen(true) : onOpenAuth())}
                className="px-5 py-3 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white text-sm font-semibold rounded-2xl transition shadow-lg shadow-indigo-500/30 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Create Blank Board
              </button>
            </div>
          </div>

          {/* Quick Template Grid */}
          <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => createTemplateBoard('architecture')}
              disabled={creatingTemplate !== null}
              className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition group disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs mb-1">
                {creatingTemplate === 'architecture' ? (
                  <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Layers className="w-4 h-4 text-indigo-400" />
                )}
                <span>Architecture Blueprint</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">React, Express, microservices & AI flow diagram</p>
            </button>

            <button
              onClick={() => createTemplateBoard('brainstorm')}
              disabled={creatingTemplate !== null}
              className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition group disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs mb-1">
                {creatingTemplate === 'brainstorm' ? (
                  <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-400" />
                )}
                <span>Product Ideation</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">Color-coded sticky note clusters for Q4 features</p>
            </button>

            <button
              onClick={() => createTemplateBoard('flowchart')}
              disabled={creatingTemplate !== null}
              className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition group disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-emerald-300 font-semibold text-xs mb-1">
                {creatingTemplate === 'flowchart' ? (
                  <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <GitPullRequest className="w-4 h-4 text-emerald-400" />
                )}
                <span>User Journey Flow</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">Interactive step-by-step onboarding sequence</p>
            </button>

            <button
              onClick={() => createTemplateBoard('chart')}
              disabled={creatingTemplate !== null}
              className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition group disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-cyan-300 font-semibold text-xs mb-1">
                {creatingTemplate === 'chart' ? (
                  <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                )}
                <span>Performance Metrics</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">Interactive bar & pie charts with customizable data</p>
            </button>
          </div>
        </section>

        {/* Board Search & Header Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search whiteboards by title or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white shadow-sm"
            />
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Clock className="w-4 h-4" /> Total Boards: <span className="text-slate-900 dark:text-white font-bold">{boards.length}</span>
          </div>
        </div>

        {/* Board Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : filteredBoards.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
              <FolderPlus className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              {searchQuery ? 'No matching boards found' : 'No whiteboards created yet'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs max-w-md mx-auto mb-6">
              {searchQuery
                ? 'Try adjusting your search terms or create a new board.'
                : 'Click below to launch your first infinite AI canvas or choose from our pre-built templates.'}
            </p>
            <button
              onClick={() => (user ? setIsCreateOpen(true) : onOpenAuth())}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Create First Board
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBoards.map((board) => (
              <div
                key={board.id}
                onClick={() => onSelectBoard(board.id)}
                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-2xl p-5 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                      <Shield className="w-3 h-3 text-indigo-500" />
                      {board.myRole || (board.ownerId === user?.id ? 'OWNER' : 'MEMBER')}
                    </span>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingBoard(board);
                          setEditTitle(board.title);
                        }}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDuplicate(e, board)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {board.ownerId === user?.id && (
                        <button
                          onClick={(e) => handleDelete(e, board.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1 mb-1">
                    {board.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[32px] mb-4">
                    {board.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{board.memberCount || 1} members</span>
                  </div>
                  <div className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold group-hover:translate-x-1 transition-transform">
                    <span>Open Canvas</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Board Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Create New Whiteboard</h3>
            <form onSubmit={handleCreateBoard} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Board Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q4 System Specs & AI Features"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Short overview of what this board is for..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Create Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Board Modal */}
      {editingBoard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Rename Whiteboard</h3>
            <form onSubmit={handleSaveRename} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBoard(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition"
                >
                  Save Title
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
