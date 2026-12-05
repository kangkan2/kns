import React, { useState } from 'react';
import { Server, User, Lock, Key, X, CheckCircle, AlertCircle } from 'lucide-react';
import { jellyfinApi } from '../services/jellyfinApi';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [serverUrl, setServerUrl] = useState(jellyfinApi.getServerUrl());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    jellyfinApi.setServerUrl(serverUrl);
    const ok = await jellyfinApi.pingServer();
    setTestResult(ok);
    setTesting(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      jellyfinApi.setServerUrl(serverUrl);
      await jellyfinApi.authenticate(username, password);
      onLoginSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-[#13141b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-[#1b1c24]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#aa5cc3] to-[#7b2cbf] flex items-center justify-center">
              <Server className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Connect to Jellyfin</h2>
              <p className="text-xs text-slate-400">KNS Client Configuration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleLogin} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Server URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Server URL</span>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="text-[11px] text-[#aa5cc3] hover:underline"
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </label>
            <div className="relative">
              <Server className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="https://kn.kevx.qzz.io"
                required
                className="w-full bg-[#1b1c24] text-white placeholder-slate-500 text-sm rounded-xl pl-10 pr-10 py-2.5 border border-white/10 focus:outline-none focus:border-[#aa5cc3]"
              />
              {testResult !== null && (
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                  {testResult ? (
                    <div title="Server reachable!">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                  ) : (
                    <div title="Server unreachable or CORS restricted">
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                    </div>
                  )}
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-500">Default: https://kn.kevx.qzz.io</p>
          </div>

          {/* Username */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Username</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter Jellyfin username"
                required
                className="w-full bg-[#1b1c24] text-white placeholder-slate-500 text-sm rounded-xl pl-10 pr-4 py-2.5 border border-white/10 focus:outline-none focus:border-[#aa5cc3]"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-[#1b1c24] text-white placeholder-slate-500 text-sm rounded-xl pl-10 pr-4 py-2.5 border border-white/10 focus:outline-none focus:border-[#aa5cc3]"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] hover:opacity-90 text-white font-semibold text-sm shadow-lg shadow-purple-900/30 transition-all disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In to Server'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
