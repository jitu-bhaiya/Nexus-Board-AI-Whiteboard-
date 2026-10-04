/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { PasswordStrengthIndicator } from './PasswordStrengthIndicator';
import {
  Sparkles,
  LogIn,
  UserPlus,
  X,
  Shield,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  AlertCircle,
  Check
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'signup';
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 40 : -40,
    opacity: 0
  }),
  center: {
    x: 0,
    opacity: 1
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 40 : -40,
    opacity: 0
  })
};

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login'
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [direction, setDirection] = useState<number>(initialMode === 'signup' ? 1 : -1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [metCount, setMetCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const { login, signup, demoLogin } = useAuth();

  const handleModeChange = (newMode: 'login' | 'signup') => {
    if (newMode === mode) return;
    setDirection(newMode === 'signup' ? 1 : -1);
    setMode(newMode);
    setError(null);
  };

  if (!isOpen) return null;

  const triggerSuccessAndClose = () => {
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 1200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && metCount < 3) {
      setError('Please choose a stronger password matching at least 3 security rules.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(email, password, name);
      }
      triggerSuccessAndClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please check credentials.');
      setLoading(false);
    }
  };

  const handleDemoClick = async (role: 'alex' | 'sara') => {
    setError(null);
    setLoading(true);
    try {
      await demoLogin(role);
      triggerSuccessAndClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo access failed');
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition z-10"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Top Banner */}
          <div className="p-6 pb-4 bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-950 text-white relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
            
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-500/30">
                N
              </div>
              <span className="text-xl font-extrabold tracking-tight">NexusBoard AI</span>
            </div>
            <p className="text-slate-300 text-xs font-medium leading-relaxed">
              {mode === 'login'
                ? 'Sign in to sync your whiteboards and collaborate live with Gemini AI.'
                : 'Create a secure account with real-time password policy validation.'}
            </p>

            {/* Mode Segmented Tab Toggle with Spring Layout Slider Pill */}
            <div className="mt-5 p-1 bg-white/10 backdrop-blur-md rounded-xl flex items-center gap-1 border border-white/10 relative">
              <button
                type="button"
                onClick={() => handleModeChange('login')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 relative z-10 ${
                  mode === 'login' ? 'text-slate-900' : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode === 'login' && (
                  <motion.div
                    layoutId="tabPill"
                    className="absolute inset-0 bg-white rounded-lg shadow-md"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <LogIn className="w-3.5 h-3.5" /> Sign In
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('signup')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 relative z-10 ${
                  mode === 'signup' ? 'text-slate-900' : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode === 'signup' && (
                  <motion.div
                    layoutId="tabPill"
                    className="absolute inset-0 bg-white rounded-lg shadow-md"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" /> Register
                </span>
              </button>
            </div>
          </div>

          {/* Modal Form Content OR Success Screen */}
          <div className="p-6 sm:p-8 pt-6 relative min-h-[340px] overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
              {isSuccess ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="py-12 flex flex-col items-center justify-center text-center space-y-4"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.2, 1] }}
                    transition={{ duration: 0.5, ease: 'backOut' }}
                    className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500 text-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20"
                  >
                    <Check className="w-8 h-8 stroke-[3]" />
                  </motion.div>
                  <div>
                    <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Authentication Successful!
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Welcome back! Redirecting to your AI whiteboards...
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={mode}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                >
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-5 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 rounded-2xl text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === 'signup' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type="text"
                            required
                            placeholder="e.g. Alex Rivera"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white transition"
                          />
                        </div>
                      </motion.div>
                    )}

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="email"
                          required
                          placeholder="alex@nexusboard.ai"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                        Password
                      </label>
                      <div className="relative mb-2">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {/* Reusable Password Strength Indicator in Signup Mode */}
                      {mode === 'signup' && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 overflow-hidden"
                        >
                          <PasswordStrengthIndicator
                            password={password}
                            onChangeScore={(count) => setMetCount(count)}
                            showChecklist={true}
                          />
                        </motion.div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || (mode === 'signup' && metCount < 2)}
                      className="w-full mt-3 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold rounded-2xl transition shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 text-xs disabled:opacity-50"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : mode === 'login' ? (
                        <>
                          <LogIn className="w-4 h-4" /> Continue to Whiteboard
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" /> Create Free Account
                        </>
                      )}
                    </button>
                  </form>

                  {/* Quick Demo Divider */}
                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                    </div>
                    <div className="relative flex justify-center text-[10px] uppercase tracking-wider font-extrabold">
                      <span className="bg-white dark:bg-slate-900 px-3 text-slate-400">Instant Demo Profiles</span>
                    </div>
                  </div>

                  {/* Demo Account Cards */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => handleDemoClick('alex')}
                      type="button"
                      disabled={loading}
                      className="p-3 border border-slate-200 dark:border-slate-700/80 hover:border-indigo-500 dark:hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-2xl transition text-left flex items-center gap-2.5 group"
                    >
                      <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Alex Rivera</div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Owner Role</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleDemoClick('sara')}
                      type="button"
                      disabled={loading}
                      className="p-3 border border-slate-200 dark:border-slate-700/80 hover:border-indigo-500 dark:hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-2xl transition text-left flex items-center gap-2.5 group"
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Sara Chen</div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Editor Role</div>
                      </div>
                    </button>
                  </div>

                  {/* Bottom Switch Mode Text */}
                  <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {mode === 'login' ? (
                      <>
                        Don't have an account?{' '}
                        <button
                          type="button"
                          onClick={() => handleModeChange('signup')}
                          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                        >
                          Create one now
                        </button>
                      </>
                    ) : (
                      <>
                        Already registered?{' '}
                        <button
                          type="button"
                          onClick={() => handleModeChange('login')}
                          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                        >
                          Sign in here
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
