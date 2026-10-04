/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Board,
  BoardElement,
  ElementType,
  ToolType,
  UserPresence,
  Point,
  ChartConfig
} from '../../types/index';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  joinBoardRoom,
  leaveBoardRoom,
  emitCursorMove,
  emitElementUpsert,
  emitElementsBatchUpsert,
  emitElementDelete,
  emitElementsBatchDelete,
  subscribeToPresence,
  subscribeToCursorMoves,
  subscribeToElementUpserts,
  subscribeToBatchElementUpserts,
  subscribeToElementDeletes,
  subscribeToBatchElementDeletes
} from '../../services/socket';
import { ElementRenderer } from './ElementRenderer';
import { SelectionBox } from './SelectionBox';
import { LiveCursors } from './LiveCursors';
import { TopNavbar } from './TopNavbar';
import { CanvasToolbar } from './CanvasToolbar';
import { AIToolkitModal } from '../modals/AIToolkitModal';
import { ShareModal } from '../modals/ShareModal';
import { ExportModal } from '../modals/ExportModal';

interface InfiniteCanvasProps {
  boardId: string;
  onBackToDashboard: () => void;
}

export const InfiniteCanvas: React.FC<InfiniteCanvasProps> = ({ boardId, onBackToDashboard }) => {
  const { user } = useAuth();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Board State
  const [board, setBoard] = useState<Board | null>(null);
  const [elements, setElements] = useState<BoardElement[]>([]);
  const [presenceList, setPresenceList] = useState<UserPresence[]>([]);
  const [liveCursors, setLiveCursors] = useState<Map<string, UserPresence>>(new Map());

  // Matrix Viewport State (Infinite Canvas Transform)
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Tool & Active Selection
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [strokeColor, setStrokeColor] = useState('#0f172a');
  const [fillColor, setFillColor] = useState('#ffffff');
  const [strokeWidth, setStrokeWidth] = useState(2);

  // Drawing & Interaction State
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawPoints, setDrawPoints] = useState<Point[]>([]);
  const [activeCreatingEl, setActiveCreatingEl] = useState<BoardElement | null>(null);

  // Marquee Drag Selection State
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  // Dragging / Resizing / Rotating State
  const [isDraggingElements, setIsDraggingElements] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);

  // History Engine Stack (Undo / Redo)
  const [history, setHistory] = useState<BoardElement[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Modals
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiTab, setAITab] = useState<'brainstorm' | 'flowchart' | 'chart' | 'edit' | 'summary'>('brainstorm');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Double click inline text editing
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  // Spacebar pan key state
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Push History State
  const pushHistory = useCallback((newEls: BoardElement[]) => {
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1);
      return [...next, newEls].slice(-50); // limit 50 undo states
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [historyIndex]);

  // Load Initial Board & Elements
  useEffect(() => {
    async function load() {
      try {
        const b = await api.getBoardDetails(boardId);
        setBoard(b);
        const els = await api.getBoardElements(boardId);
        setElements(els);
        setHistory([els]);
        setHistoryIndex(0);
      } catch (e) {
        console.error('Error loading board elements:', e);
      }
    }
    load();
  }, [boardId]);

  // Socket Collaboration Handlers
  useEffect(() => {
    if (!user) return;
    joinBoardRoom(boardId, { id: user.id, name: user.name, avatarUrl: user.avatarUrl });

    const unsubPresence = subscribeToPresence((list) => setPresenceList(list));

    const unsubCursors = subscribeToCursorMoves((cursor) => {
      setLiveCursors((prev) => {
        const next = new Map(prev);
        next.set(cursor.userId, cursor);
        return next;
      });
    });

    const unsubElementUpsert = subscribeToElementUpserts((updatedEl) => {
      setElements((prev) => {
        const idx = prev.findIndex((e) => e.id === updatedEl.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updatedEl;
          return next;
        }
        return [...prev, updatedEl];
      });
    });

    const unsubBatchUpsert = subscribeToBatchElementUpserts((batch) => {
      setElements((prev) => {
        const map = new Map(prev.map((e) => [e.id, e]));
        batch.forEach((e) => map.set(e.id, e));
        return Array.from(map.values());
      });
    });

    const unsubElementDelete = subscribeToElementDeletes((elId) => {
      setElements((prev) => prev.filter((e) => e.id !== elId));
    });

    const unsubBatchDelete = subscribeToBatchElementDeletes((elIds) => {
      const idSet = new Set(elIds);
      setElements((prev) => prev.filter((e) => !idSet.has(e.id)));
    });

    return () => {
      unsubPresence();
      unsubCursors();
      unsubElementUpsert();
      unsubBatchUpsert();
      unsubElementDelete();
      unsubBatchDelete();
      leaveBoardRoom(boardId, user.id);
    };
  }, [boardId, user]);

  // Screen to World Coordinates Conversion
  const screenToWorld = useCallback(
    (screenX: number, screenY: number): Point => {
      if (!svgRef.current) return { x: 0, y: 0 };
      const rect = svgRef.current.getBoundingClientRect();
      const clientX = screenX - rect.left;
      const clientY = screenY - rect.top;
      return {
        x: (clientX - pan.x) / zoom,
        y: (clientY - pan.y) / zoom
      };
    },
    [pan, zoom]
  );

  // Wheel Zoom & Pan Gestures
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = Math.min(Math.max(zoom * zoomFactor, 0.1), 5.0);
      setZoom(newZoom);
    } else {
      // Pan
      setPan((prev) => ({
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY
      }));
    }
  };

  // Pointer Down (Start creation, drag, select, pan, drawing)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 1 || activeTool === 'pan' || isSpacePressed) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    const worldPt = screenToWorld(e.clientX, e.clientY);

    // Freehand Drawing Tool
    if (activeTool === 'draw') {
      setIsDrawing(true);
      setDrawPoints([worldPt]);
      return;
    }

    // Eraser Tool
    if (activeTool === 'eraser') {
      setIsDrawing(true);
      eraseAtPoint(worldPt);
      return;
    }

    // Shape / Text / Sticky Creation Tools
    if (activeTool !== 'select') {
      const newEl: BoardElement = {
        id: `el_${crypto.randomUUID()}`,
        boardId,
        type: activeTool as ElementType,
        x: worldPt.x,
        y: worldPt.y,
        width: activeTool === 'sticky' ? 200 : activeTool === 'text' ? 180 : 120,
        height: activeTool === 'sticky' ? 180 : activeTool === 'text' ? 40 : 100,
        rotation: 0,
        stroke: strokeColor,
        fill: activeTool === 'sticky' ? '#fef9c3' : fillColor,
        strokeWidth,
        opacity: 1,
        text: activeTool === 'sticky' ? 'Double click to edit text...' : activeTool === 'text' ? 'Type text...' : '',
        fontSize: activeTool === 'sticky' ? 14 : 16,
        stickyColor: activeTool === 'sticky' ? '#fef9c3' : undefined,
        zIndex: elements.length + 1,
        createdBy: user?.id || 'demo',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (activeTool === 'line' || activeTool === 'arrow') {
        newEl.points = [
          { x: 0, y: 0 },
          { x: 120, y: 80 }
        ];
      }

      setElements((prev) => [...prev, newEl]);
      setSelectedIds([newEl.id]);
      emitElementUpsert(boardId, newEl);
      pushHistory([...elements, newEl]);
      setActiveTool('select');
      return;
    }

    // Marquee Drag Selection Start
    if (e.target === svgRef.current) {
      setSelectedIds([]);
      setMarquee({ x1: worldPt.x, y1: worldPt.y, x2: worldPt.x, y2: worldPt.y });
    }
  };

  // Pointer Move (Cursor broadcast, marquee update, drawing, element move/resize)
  const handlePointerMove = (e: React.PointerEvent) => {
    const worldPt = screenToWorld(e.clientX, e.clientY);

    // Broadcast cursor position for multiplayer
    if (user) {
      emitCursorMove(boardId, user.id, worldPt.x, worldPt.y, selectedIds[0]);
    }

    // Panning Canvas
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
      return;
    }

    // Freehand Drawing
    if (isDrawing && activeTool === 'draw') {
      setDrawPoints((prev) => [...prev, worldPt]);
      return;
    }

    // Eraser Movement
    if (isDrawing && activeTool === 'eraser') {
      eraseAtPoint(worldPt);
      return;
    }

    // Marquee Drag Update
    if (marquee) {
      setMarquee((prev) => (prev ? { ...prev, x2: worldPt.x, y2: worldPt.y } : null));
      return;
    }

    // Dragging Selected Elements
    if (isDraggingElements && selectedIds.length > 0) {
      const dx = worldPt.x - dragOffset.x;
      const dy = worldPt.y - dragOffset.y;

      const updated = elements.map((el) => {
        if (selectedIds.includes(el.id)) {
          return {
            ...el,
            x: el.x + dx,
            y: el.y + dy,
            updatedAt: new Date().toISOString()
          };
        }
        return el;
      });

      setElements(updated);
      setDragOffset({ x: worldPt.x, y: worldPt.y });
    }
  };

  // Pointer Up (Finalize drawing, marquee, drag, resize)
  const handlePointerUp = () => {
    setIsPanning(false);

    // Finalize Freehand Drawing Path
    if (isDrawing && activeTool === 'draw' && drawPoints.length > 1) {
      const xs = drawPoints.map((p) => p.x);
      const ys = drawPoints.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);

      const relativePoints = drawPoints.map((p) => ({ x: p.x - minX, y: p.y - minY }));

      const newDrawEl: BoardElement = {
        id: `el_${crypto.randomUUID()}`,
        boardId,
        type: 'draw',
        x: minX,
        y: minY,
        width: Math.max(maxX - minX, 10),
        height: Math.max(maxY - minY, 10),
        rotation: 0,
        stroke: strokeColor,
        fill: 'transparent',
        strokeWidth,
        opacity: 1,
        points: relativePoints,
        zIndex: elements.length + 1,
        createdBy: user?.id || 'demo',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setElements((prev) => [...prev, newDrawEl]);
      emitElementUpsert(boardId, newDrawEl);
      pushHistory([...elements, newDrawEl]);
    }

    setIsDrawing(false);
    setDrawPoints([]);

    // Finalize Marquee Selection Box
    if (marquee) {
      const xMin = Math.min(marquee.x1, marquee.x2);
      const xMax = Math.max(marquee.x1, marquee.x2);
      const yMin = Math.min(marquee.y1, marquee.y2);
      const yMax = Math.max(marquee.y1, marquee.y2);

      const enclosed = elements.filter(
        (el) => el.x >= xMin && el.x + el.width <= xMax && el.y >= yMin && el.y + el.height <= yMax
      );

      setSelectedIds(enclosed.map((e) => e.id));
      setMarquee(null);
    }

    // Finalize Drag / Resize Sync
    if (isDraggingElements) {
      setIsDraggingElements(false);
      const batch = elements.filter((e) => selectedIds.includes(e.id));
      if (batch.length > 0) {
        emitElementsBatchUpsert(boardId, batch);
        pushHistory(elements);
      }
    }
  };

  // Erase Elements Touched by Eraser Pointer
  const eraseAtPoint = (pt: Point) => {
    const toDelete = elements.filter(
      (el) => pt.x >= el.x && pt.x <= el.x + el.width && pt.y >= el.y && pt.y <= el.y + el.height
    );

    if (toDelete.length > 0) {
      const ids = toDelete.map((e) => e.id);
      setElements((prev) => prev.filter((e) => !ids.includes(e.id)));
      emitElementsBatchDelete(boardId, ids);
      pushHistory(elements.filter((e) => !ids.includes(e.id)));
    }
  };

  // Element Selection Click
  const handleElementPointerDown = (el: BoardElement, e: React.PointerEvent) => {
    e.stopPropagation();

    if (activeTool === 'eraser') {
      setElements((prev) => prev.filter((e) => e.id !== el.id));
      emitElementDelete(boardId, el.id);
      return;
    }

    if (e.shiftKey) {
      setSelectedIds((prev) =>
        prev.includes(el.id) ? prev.filter((id) => id !== el.id) : [...prev, el.id]
      );
    } else {
      setSelectedIds([el.id]);
    }

    const worldPt = screenToWorld(e.clientX, e.clientY);
    setIsDraggingElements(true);
    setDragOffset(worldPt);
  };

  // Delete Selected Elements
  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    setElements((prev) => prev.filter((e) => !selectedIds.includes(e.id)));
    emitElementsBatchDelete(boardId, selectedIds);
    pushHistory(elements.filter((e) => !selectedIds.includes(e.id)));
    setSelectedIds([]);
  };

  // Duplicate Selected Elements
  const handleDuplicateSelected = () => {
    if (selectedIds.length === 0) return;

    const duplicates: BoardElement[] = [];
    elements.forEach((el) => {
      if (selectedIds.includes(el.id)) {
        duplicates.push({
          ...el,
          id: `el_${crypto.randomUUID()}`,
          x: el.x + 30,
          y: el.y + 30,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
    });

    setElements((prev) => [...prev, ...duplicates]);
    setSelectedIds(duplicates.map((d) => d.id));
    emitElementsBatchUpsert(boardId, duplicates);
    pushHistory([...elements, ...duplicates]);
  };

  // Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevEls = history[historyIndex - 1];
      setHistoryIndex((prev) => prev - 1);
      setElements(prevEls);
      emitElementsBatchUpsert(boardId, prevEls);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextEls = history[historyIndex + 1];
      setHistoryIndex((prev) => prev + 1);
      setElements(nextEls);
      emitElementsBatchUpsert(boardId, nextEls);
    }
  };

  // Apply AI Brainstorm
  const handleApplyBrainstorm = (notes: { text: string; color?: string; category?: string }[]) => {
    const newEls: BoardElement[] = notes.map((note, idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      return {
        id: `el_${crypto.randomUUID()}`,
        boardId,
        type: 'sticky',
        x: 100 + col * 220,
        y: 200 + row * 200,
        width: 200,
        height: 180,
        rotation: (Math.random() - 0.5) * 4,
        stroke: '#fde047',
        fill: note.color || '#fef9c3',
        strokeWidth: 1,
        opacity: 1,
        text: `[${note.category || 'Idea'}]\n${note.text}`,
        fontSize: 14,
        stickyColor: note.color || '#fef9c3',
        zIndex: elements.length + idx + 1,
        createdBy: user?.id || 'ai',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    });

    setElements((prev) => [...prev, ...newEls]);
    emitElementsBatchUpsert(boardId, newEls);
    pushHistory([...elements, ...newEls]);
  };

  // Apply AI Flowchart
  const handleApplyFlowchart = (nodes: any[], edges: any[]) => {
    const newEls: BoardElement[] = [];

    // Create Nodes
    nodes.forEach((node, idx) => {
      newEls.push({
        id: node.id || `node_${idx}`,
        boardId,
        type: node.type === 'decision' ? 'diamond' : 'rectangle',
        x: node.x || 100 + idx * 220,
        y: node.y || 200,
        width: node.type === 'decision' ? 160 : 200,
        height: node.type === 'decision' ? 120 : 100,
        rotation: 0,
        stroke: '#6366f1',
        fill: '#e0e7ff',
        strokeWidth: 2,
        opacity: 1,
        text: node.label,
        fontSize: 14,
        zIndex: elements.length + idx + 1,
        createdBy: user?.id || 'ai',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    });

    setElements((prev) => [...prev, ...newEls]);
    emitElementsBatchUpsert(boardId, newEls);
    pushHistory([...elements, ...newEls]);
  };

  // Apply AI Chart
  const handleApplyChart = (chartConfig: ChartConfig) => {
    const chartEl: BoardElement = {
      id: `el_${crypto.randomUUID()}`,
      boardId,
      type: 'chart',
      x: 150,
      y: 150,
      width: 440,
      height: 280,
      rotation: 0,
      stroke: '#3b82f6',
      fill: '#ffffff',
      strokeWidth: 2,
      opacity: 1,
      chartConfig,
      zIndex: elements.length + 1,
      createdBy: user?.id || 'ai',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setElements((prev) => [...prev, chartEl]);
    emitElementUpsert(boardId, chartEl);
    pushHistory([...elements, chartEl]);
  };

  // Apply AI Edit Selection
  const handleApplyEditSelection = (newText: string) => {
    if (selectedIds.length === 0) return;
    const updated = elements.map((el) => {
      if (selectedIds.includes(el.id)) {
        return { ...el, text: newText, updatedAt: new Date().toISOString() };
      }
      return el;
    });

    setElements(updated);
    emitElementsBatchUpsert(
      boardId,
      updated.filter((e) => selectedIds.includes(e.id))
    );
    pushHistory(updated);
  };

  // Image Upload Trigger
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const fileData = reader.result as string;
      try {
        const asset = await api.uploadAsset(boardId, file.name, fileData, file.type);
        const imgEl: BoardElement = {
          id: `el_${crypto.randomUUID()}`,
          boardId,
          type: 'image',
          x: 200,
          y: 200,
          width: 320,
          height: 220,
          rotation: 0,
          stroke: '#cbd5e1',
          fill: '#ffffff',
          strokeWidth: 1,
          opacity: 1,
          imageUrl: asset.fileUrl,
          zIndex: elements.length + 1,
          createdBy: user?.id || 'user',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        setElements((prev) => [...prev, imgEl]);
        emitElementUpsert(boardId, imgEl);
        pushHistory([...elements, imgEl]);
      } catch (err) {
        alert('Failed to upload image');
      }
    };
    reader.readAsDataURL(file);
  };

  // Export Board Canvas to PNG
  const handleExportPNG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    canvas.width = 1920;
    canvas.height = 1080;

    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const a = document.createElement('a');
        a.download = `${board?.title || 'Whiteboard'}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      }
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  // Export Board Canvas to SVG
  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = `${board?.title || 'Whiteboard'}.svg`;
    a.href = url;
    a.click();
  };

  // Calculate Bounding Box of Selected Elements
  const getSelectedBounds = () => {
    const selectedEls = elements.filter((e) => selectedIds.includes(e.id));
    if (selectedEls.length === 0) return null;

    const xs = selectedEls.map((e) => e.x);
    const ys = selectedEls.map((e) => e.y);
    const rights = selectedEls.map((e) => e.x + e.width);
    const bottoms = selectedEls.map((e) => e.y + e.height);

    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...rights);
    const maxY = Math.max(...bottoms);

    return {
      x: minX,
      y: minY,
      width: Math.max(maxX - minX, 10),
      height: Math.max(maxY - minY, 10),
      rotation: selectedEls.length === 1 ? selectedEls[0].rotation : 0
    };
  };

  const selectedBounds = getSelectedBounds();

  return (
    <div className="relative w-screen h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden select-none font-sans">
      {/* Hidden File Input for Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileChange}
        className="hidden"
      />

      {/* Top Floating Navbar */}
      {board && (
        <TopNavbar
          board={board}
          userRole={board.myRole}
          presenceList={presenceList}
          onBack={onBackToDashboard}
          onUpdateTitle={async (title) => {
            await api.updateBoard(boardId, { title });
            setBoard((prev) => (prev ? { ...prev, title } : null));
          }}
          onOpenShare={() => setIsShareOpen(true)}
          onOpenExport={() => setIsExportOpen(true)}
          onOpenAI={(tab) => {
            setAITab(tab || 'brainstorm');
            setIsAIOpen(true);
          }}
        />
      )}

      {/* SVG Infinite Canvas viewport */}
      <svg
        ref={svgRef}
        className={`w-full h-full cursor-${activeTool === 'pan' || isPanning ? 'grab' : activeTool === 'draw' ? 'crosshair' : 'default'}`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {/* Infinite Grid Background Pattern */}
        <defs>
          <pattern
            id="grid-pattern"
            width={32 * zoom}
            height={32 * zoom}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${pan.x}, ${pan.y})`}
          >
            <circle cx={2 * zoom} cy={2 * zoom} r={1 * zoom} fill="#cbd5e1" className="dark:fill-slate-800" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-pattern)" />

        {/* Canvas World Transform Group */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Render Elements */}
          {elements.map((el) => (
            <g key={el.id} onPointerDown={(e) => handleElementPointerDown(el, e)}>
              <ElementRenderer
                element={el}
                isSelected={selectedIds.includes(el.id)}
                isEditingText={editingTextId === el.id}
              />
            </g>
          ))}

          {/* Active Freehand Draw Preview Path */}
          {isDrawing && activeTool === 'draw' && drawPoints.length > 1 && (
            <path
              d={drawPoints.reduce((acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '')}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Marquee Drag Box Preview */}
          {marquee && (
            <rect
              x={Math.min(marquee.x1, marquee.x2)}
              y={Math.min(marquee.y1, marquee.y2)}
              width={Math.abs(marquee.x2 - marquee.x1)}
              height={Math.abs(marquee.y2 - marquee.y1)}
              fill="rgba(99, 102, 241, 0.1)"
              stroke="#6366f1"
              strokeWidth={1}
              strokeDasharray="4,4"
            />
          )}

          {/* Selection Box & Resize Handles */}
          {selectedBounds && (
            <SelectionBox
              bounds={selectedBounds}
              isMultiSelect={selectedIds.length > 1}
            />
          )}

          {/* Multiplayer Live Cursors */}
          <LiveCursors cursors={Array.from(liveCursors.values())} currentUserId={user?.id} />
        </g>
      </svg>

      {/* Canvas Tool Floating Palette & Controls */}
      <CanvasToolbar
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        strokeColor={strokeColor}
        onStrokeColorChange={setStrokeColor}
        fillColor={fillColor}
        onFillColorChange={setFillColor}
        strokeWidth={strokeWidth}
        onStrokeWidthChange={setStrokeWidth}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(z * 1.2, 5))}
        onZoomOut={() => setZoom((z) => Math.max(z * 0.8, 0.1))}
        onZoomReset={() => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
        selectedCount={selectedIds.length}
        onDeleteSelected={handleDeleteSelected}
        onDuplicateSelected={handleDuplicateSelected}
        onOpenAI={(tab) => {
          setAITab(tab);
          setIsAIOpen(true);
        }}
        onTriggerImageUpload={() => fileInputRef.current?.click()}
      />

      {/* AI Brainstorm & Flowchart Modal */}
      <AIToolkitModal
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        initialTab={aiTab}
        selectedElements={elements.filter((e) => selectedIds.includes(e.id))}
        boardElements={elements}
        onApplyBrainstorm={handleApplyBrainstorm}
        onApplyFlowchart={handleApplyFlowchart}
        onApplyChart={handleApplyChart}
        onApplyEditSelection={handleApplyEditSelection}
      />

      {/* Share / Invitation Modal */}
      {board && (
        <ShareModal
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          boardId={board.id}
        />
      )}

      {/* Export Modal */}
      {board && (
        <ExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          boardTitle={board.title}
          onExportPNG={handleExportPNG}
          onExportSVG={handleExportSVG}
        />
      )}
    </div>
  );
};
