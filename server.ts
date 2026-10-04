/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { db } from './server/db.js';
import {
  authenticateToken,
  optionalToken,
  generateToken,
  hashPassword,
  comparePassword,
  AuthenticatedRequest
} from './server/auth.js';
import {
  generateBrainstorm,
  generateFlowchart,
  generateChartData,
  editSelectedContent,
  generateBoardSummary
} from './server/ai.js';
import { UserPresence, BoardElement } from './src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Socket.IO Server Setup
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Map to track active user presence per board: boardId -> Map<userId, UserPresence>
const activeBoardPresence = new Map<string, Map<string, UserPresence>>();

io.on('connection', (socket) => {
  let currentBoardId: string | null = null;
  let currentUser: { id: string; name: string; avatarUrl?: string } | null = null;

  socket.on('join-board', ({ boardId, user }: { boardId: string; user: { id: string; name: string; avatarUrl?: string } }) => {
    currentBoardId = boardId;
    currentUser = user;
    socket.join(boardId);

    if (!activeBoardPresence.has(boardId)) {
      activeBoardPresence.set(boardId, new Map());
    }

    const boardMap = activeBoardPresence.get(boardId)!;
    const colors = ['#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f97316'];
    const userColor = colors[Math.abs(user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % colors.length];

    const presence: UserPresence = {
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatarUrl,
      color: userColor,
      x: 0,
      y: 0,
      lastSeen: Date.now()
    };

    boardMap.set(user.id, presence);

    // Broadcast presence list to all room members
    io.to(boardId).emit('presence-update', Array.from(boardMap.values()));
  });

  socket.on('leave-board', ({ boardId, userId }: { boardId: string; userId: string }) => {
    socket.leave(boardId);
    if (activeBoardPresence.has(boardId)) {
      const boardMap = activeBoardPresence.get(boardId)!;
      boardMap.delete(userId);
      io.to(boardId).emit('presence-update', Array.from(boardMap.values()));
    }
  });

  socket.on('cursor-move', ({ boardId, userId, x, y, activeElementId }: { boardId: string; userId: string; x: number; y: number; activeElementId?: string }) => {
    if (activeBoardPresence.has(boardId)) {
      const boardMap = activeBoardPresence.get(boardId)!;
      const userPres = boardMap.get(userId);
      if (userPres) {
        userPres.x = x;
        userPres.y = y;
        userPres.activeElementId = activeElementId;
        userPres.lastSeen = Date.now();
        socket.to(boardId).emit('cursor-moved', userPres);
      }
    }
  });

  socket.on('element-upsert', ({ boardId, element }: { boardId: string; element: BoardElement }) => {
    db.saveBoardElement(element);
    socket.to(boardId).emit('element-upserted', element);
  });

  socket.on('elements-upsert-batch', ({ boardId, elements }: { boardId: string; elements: BoardElement[] }) => {
    db.saveBoardElements(elements);
    socket.to(boardId).emit('elements-upserted-batch', elements);
  });

  socket.on('element-delete', ({ boardId, elementId }: { boardId: string; elementId: string }) => {
    db.deleteBoardElement(boardId, elementId);
    socket.to(boardId).emit('element-deleted', elementId);
  });

  socket.on('elements-delete-batch', ({ boardId, elementIds }: { boardId: string; elementIds: string[] }) => {
    db.deleteBoardElements(boardId, elementIds);
    socket.to(boardId).emit('elements-deleted-batch', elementIds);
  });

  socket.on('disconnect', () => {
    if (currentBoardId && currentUser) {
      if (activeBoardPresence.has(currentBoardId)) {
        const boardMap = activeBoardPresence.get(currentBoardId)!;
        boardMap.delete(currentUser.id);
        io.to(currentBoardId).emit('presence-update', Array.from(boardMap.values()));
      }
    }
  });
});

// ================= API ROUTES =================

// --- Auth Routes ---
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      res.status(400).json({ error: 'Email, name, and password are required' });
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      res.status(400).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const userId = `usr_${crypto.randomUUID()}`;
    const user = await db.createUser({
      id: userId,
      email,
      name,
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
      passwordHash,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const token = generateToken(user);
    res.json({ user, token });
  } catch (err) {
    console.error('Signup Error:', err);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const userWithHash = await db.findUserByEmail(email);
    if (!userWithHash) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await comparePassword(password, userWithHash.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const { passwordHash, ...user } = userWithHash;
    const token = generateToken(user);
    res.json({ user, token });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ error: 'Failed to sign in' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

// --- Boards Routes ---
app.get('/api/boards', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const boards = await db.getUserBoards(req.user!.id);
    res.json(boards);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

app.post('/api/boards', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }
    const board = await db.createBoard(title, description, req.user!);
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create board' });
  }
});

app.get('/api/boards/:id', optionalToken, async (req: AuthenticatedRequest, res) => {
  try {
    const board = await db.getBoardById(req.params.id, req.user?.id);
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch board details' });
  }
});

app.put('/api/boards/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const board = await db.getBoardById(req.params.id, req.user!.id);
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    if (board.myRole !== 'OWNER' && board.myRole !== 'EDITOR') {
      res.status(403).json({ error: 'Permission denied: Insufficient board privileges' });
      return;
    }
    const updated = await db.updateBoard(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update board' });
  }
});

app.delete('/api/boards/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const board = await db.getBoardById(req.params.id, req.user!.id);
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    if (board.ownerId !== req.user!.id) {
      res.status(403).json({ error: 'Only board owner can delete this board' });
      return;
    }
    await db.deleteBoard(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete board' });
  }
});

app.post('/api/boards/:id/duplicate', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { title } = req.body;
    const duplicated = await db.duplicateBoard(req.params.id, title || 'Copy of Board', req.user!);
    if (!duplicated) {
      res.status(404).json({ error: 'Original board not found' });
      return;
    }
    res.json(duplicated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to duplicate board' });
  }
});

// --- Elements Routes ---
app.get('/api/boards/:id/elements', optionalToken, async (req: AuthenticatedRequest, res) => {
  try {
    const elements = await db.getBoardElements(req.params.id);
    res.json(elements);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch board elements' });
  }
});

app.post('/api/boards/:id/elements', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { elements } = req.body;
    if (Array.isArray(elements)) {
      const saved = await db.saveBoardElements(elements);
      res.json(saved);
    } else {
      const saved = await db.saveBoardElement(req.body);
      res.json(saved);
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to save elements' });
  }
});

// --- Members & Invitations Routes ---
app.get('/api/boards/:id/members', optionalToken, async (req: AuthenticatedRequest, res) => {
  try {
    const members = await db.getBoardMembers(req.params.id);
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch board members' });
  }
});

app.post('/api/boards/:id/members', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { email, role } = req.body;
    const userToInvite = await db.findUserByEmail(email);
    if (!userToInvite) {
      res.status(404).json({ error: 'User with provided email not found' });
      return;
    }
    const member = await db.addBoardMember(req.params.id, userToInvite, role || 'EDITOR');
    res.json(member);
  } catch (err) {
    res.status(500).json({ error: 'Failed to invite member' });
  }
});

// --- Assets / Image Uploads Routes ---
app.post('/api/boards/:id/upload', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { fileName, fileData, fileType } = req.body;
    if (!fileData) {
      res.status(400).json({ error: 'Missing image payload' });
      return;
    }
    const assetId = `asset_${crypto.randomUUID()}`;
    const asset = {
      id: assetId,
      boardId: req.params.id,
      fileName: fileName || 'uploaded_image.png',
      fileType: fileType || 'image/png',
      fileUrl: fileData, // Base64 or object storage URL
      fileSize: Math.round((fileData.length * 3) / 4),
      uploadedBy: req.user!.id,
      createdAt: new Date().toISOString()
    };
    await db.createAsset(asset);
    res.json(asset);
  } catch (err) {
    res.status(500).json({ error: 'Failed to upload asset' });
  }
});

// --- AI Service API Endpoints ---
app.post('/api/ai/brainstorm', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { prompt, context } = req.body;
    const result = await generateBrainstorm(prompt, context);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'AI Brainstorming failed' });
  }
});

app.post('/api/ai/flowchart', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { prompt } = req.body;
    const result = await generateFlowchart(prompt);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'AI Flowchart generation failed' });
  }
});

app.post('/api/ai/chart', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { prompt } = req.body;
    const result = await generateChartData(prompt);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'AI Chart generation failed' });
  }
});

app.post('/api/ai/edit-selection', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { selectedText, instruction } = req.body;
    const result = await editSelectedContent(selectedText, instruction);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'AI Content edit failed' });
  }
});

app.post('/api/ai/summary', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { elements } = req.body;
    const result = await generateBoardSummary(elements || []);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'AI Board Summary failed' });
  }
});

// ================= VITE DEV / PROD SERVER BINDING =================
async function startServer() {
  const PORT = process.env.PORT || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, () => {
    console.log(`NexusBoard AI Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
