/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuthResponse, Board, BoardElement, BoardMember, User, AIResult, Asset } from '../types/index';

const TOKEN_KEY = 'nexusboard_jwt_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function fetchAPI<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(errData.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Auth
  async signup(email: string, password: string, name: string): Promise<AuthResponse> {
    const res = await fetchAPI<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name })
    });
    setStoredToken(res.token);
    return res;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetchAPI<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setStoredToken(res.token);
    return res;
  },

  async getCurrentUser(): Promise<{ user: User }> {
    return fetchAPI<{ user: User }>('/api/auth/me');
  },

  // Boards
  async getBoards(): Promise<Board[]> {
    return fetchAPI<Board[]>('/api/boards');
  },

  async createBoard(title: string, description?: string): Promise<Board> {
    return fetchAPI<Board>('/api/boards', {
      method: 'POST',
      body: JSON.stringify({ title, description })
    });
  },

  async getBoardDetails(boardId: string): Promise<Board> {
    return fetchAPI<Board>(`/api/boards/${boardId}`);
  },

  async updateBoard(boardId: string, updates: Partial<Board>): Promise<Board> {
    return fetchAPI<Board>(`/api/boards/${boardId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },

  async deleteBoard(boardId: string): Promise<{ success: boolean }> {
    return fetchAPI<{ success: boolean }>(`/api/boards/${boardId}`, {
      method: 'DELETE'
    });
  },

  async duplicateBoard(boardId: string, title?: string): Promise<Board> {
    return fetchAPI<Board>(`/api/boards/${boardId}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({ title })
    });
  },

  // Elements
  async getBoardElements(boardId: string): Promise<BoardElement[]> {
    return fetchAPI<BoardElement[]>(`/api/boards/${boardId}/elements`);
  },

  async saveElements(boardId: string, elements: BoardElement[]): Promise<BoardElement[]> {
    return fetchAPI<BoardElement[]>(`/api/boards/${boardId}/elements`, {
      method: 'POST',
      body: JSON.stringify({ elements })
    });
  },

  // Members
  async getBoardMembers(boardId: string): Promise<BoardMember[]> {
    return fetchAPI<BoardMember[]>(`/api/boards/${boardId}/members`);
  },

  async inviteMember(boardId: string, email: string, role: string): Promise<BoardMember> {
    return fetchAPI<BoardMember>(`/api/boards/${boardId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email, role })
    });
  },

  // Asset Upload
  async uploadAsset(boardId: string, fileName: string, fileData: string, fileType?: string): Promise<Asset> {
    return fetchAPI<Asset>(`/api/boards/${boardId}/upload`, {
      method: 'POST',
      body: JSON.stringify({ fileName, fileData, fileType })
    });
  },

  // AI Operations
  async aiBrainstorm(prompt: string, context?: string): Promise<AIResult> {
    return fetchAPI<AIResult>('/api/ai/brainstorm', {
      method: 'POST',
      body: JSON.stringify({ prompt, context })
    });
  },

  async aiFlowchart(prompt: string): Promise<AIResult> {
    return fetchAPI<AIResult>('/api/ai/flowchart', {
      method: 'POST',
      body: JSON.stringify({ prompt })
    });
  },

  async aiChart(prompt: string): Promise<AIResult> {
    return fetchAPI<AIResult>('/api/ai/chart', {
      method: 'POST',
      body: JSON.stringify({ prompt })
    });
  },

  async aiEditSelection(selectedText: string, instruction: string): Promise<AIResult> {
    return fetchAPI<AIResult>('/api/ai/edit-selection', {
      method: 'POST',
      body: JSON.stringify({ selectedText, instruction })
    });
  },

  async aiSummary(elements: BoardElement[]): Promise<AIResult> {
    return fetchAPI<AIResult>('/api/ai/summary', {
      method: 'POST',
      body: JSON.stringify({ elements })
    });
  }
};
