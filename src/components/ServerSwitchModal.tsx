import React, { useState } from 'react';
import { Server, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { jellyfinApi } from '../services/jellyfinApi';

interface ServerSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onServerChanged: () => void;
}

const PRESET_SERVERS = [
  { name: 'KNS Cloud Server', url: 'https://kn.kevx.qzz.io' },
  { name: 'Local Network Server', url: 'http://192.168.1.5:8096' }
];

export const ServerSwitchModal: React.FC<ServerSwitchModalProps> = ({ isOpen, onClose, onServerChanged }) => {
  const [currentUrl, setCurrentUrl] = useState(jellyfinApi.getServerUrl());
  const [customUrl, setCustomUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<boolean | null>(null);

  if (!isOpen) return null;

  const handleSelectServer = async (url: string) => {
    setTesting(true);
    jellyfinApi.setServerUrl(url);
    setCurrentUrl(url);
    const ok = await jellyfinApi.pingServer();
    setTestResult(ok);
    setTesting(false);
    if (ok) {
      onServerChanged();
      onClose();
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl) return;
    let formatted = customUrl.trim();
    if (!formatted.startsWith('http://') && !formatted.startsWith('https://')) {
      formatted = `http://${formatted}`;
    }
    await handleSelectServer(formatted);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#13141b] border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#aa5cc3] to-[#7b2cbf] flex items-center justify-center mx-auto shadow-lg shadow-purple-900/40">
            <Server className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-black text-white">Switch Jellyfin Server</h2>
          <p className="text-xs text-slate-400">Select or enter your Jellyfin server address</p>
        </div>

        {/* Preset Servers */}
        <div className="space-y-3">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Presets</label>
          {PRESET_SERVERS.map((server) => {
            const isSelected = currentUrl === server.url;
            return (
              <button
                key={server.url}
                onClick={() => handleSelectServer(server.url)}
                className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
                  isSelected
                    ? 'bg-purple-600/20 border-purple-500/50 text-white shadow-lg'
                    : 'bg-[#1b1c24] border-white/10 text-slate-300 hover:border-white/20'
                }`}
              >
                <div>
                  <h4 className="font-bold text-sm text-white">{server.name}</h4>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{server.url}</p>
                </div>
                {isSelected && <CheckCircle className="w-5 h-5 text-purple-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Custom Server Input */}
        <form onSubmit={handleCustomSubmit} className="space-y-3 pt-2">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Custom Server IP / URL</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="192.168.1.5:8096"
              className="flex-1 bg-[#1b1c24] text-white placeholder-slate-500 text-sm rounded-xl px-4 py-3 border border-white/10 focus:outline-none focus:border-[#aa5cc3]"
            />
            <button
              type="submit"
              disabled={testing}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] text-white font-bold text-xs shadow-lg hover:opacity-90 transition-all flex items-center gap-1.5 shrink-0"
            >
              <span>{testing ? 'Connecting...' : 'Connect'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          {testResult === false && (
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium pt-1">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Could not connect to this server. Check IP and network.</span>
            </div>
          )}
        </form>

        <div className="pt-2 text-center">
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Cancel / Close
          </button>
        </div>
      </div>
    </div>
  );
};
