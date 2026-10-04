/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Dashboard } from './components/dashboard/Dashboard';
import { InfiniteCanvas } from './components/canvas/InfiniteCanvas';
import { AuthModal } from './components/auth/AuthModal';

function MainApp() {
  const { user, loading } = useAuth();
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white font-sans">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center font-black text-2xl shadow-xl shadow-indigo-600/30 animate-bounce mb-4">
          N
        </div>
        <div className="flex items-center gap-2 text-slate-400 font-semibold text-sm">
          <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Initializing NexusBoard AI...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      {activeBoardId ? (
        <InfiniteCanvas
          boardId={activeBoardId}
          onBackToDashboard={() => setActiveBoardId(null)}
        />
      ) : (
        <Dashboard
          onSelectBoard={(id) => setActiveBoardId(id)}
          onOpenAuth={() => setIsAuthOpen(true)}
        />
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
