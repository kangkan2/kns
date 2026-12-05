import React, { useState } from 'react';
import { Settings, Server, CheckCircle, AlertCircle, RefreshCw, LogOut, HardDrive, ArrowRight } from 'lucide-react';
import { jellyfinApi } from '../services/jellyfinApi';

interface SettingsViewProps {
  onLogout: () => void;
  onRefresh: () => void;
  onOpenServerSwitch: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onLogout, onRefresh, onOpenServerSwitch }) => {
  const [serverUrl, setServerUrl] = useState(jellyfinApi.getServerUrl());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveOffline, setSaveOffline] = useState<boolean>(
    localStorage.getItem('kns_save_offline') !== 'false'
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    jellyfinApi.setServerUrl(serverUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    onRefresh();
  };

  const handleTest = async () => {
    setTesting(true);
    jellyfinApi.setServerUrl(serverUrl);
    const ok = await jellyfinApi.pingServer();
    setTestResult(ok);
    setTesting(false);
  };

  const toggleOfflineSave = () => {
    const next = !saveOffline;
    setSaveOffline(next);
    localStorage.setItem('kns_save_offline', String(next));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12 animate-fade-in">
      <div>
        <h2 className="text-2xl font-black text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-cyan-400" />
          <span>KNS Settings</span>
        </h2>
        <p className="text-xs text-slate-400">Configure Jellyfin server connection and offline preferences</p>
      </div>

      <div className="bg-[#171821] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        {/* Switch Server Card */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#1b1c24] border border-white/10">
          <div>
            <p className="text-sm font-semibold text-white">Jellyfin Server Selection</p>
            <p className="text-xs text-slate-400">Switch between Cloud and Local Network servers</p>
          </div>
          <button
            onClick={onOpenServerSwitch}
            className="px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-bold text-xs flex items-center gap-2 shadow transition-all shrink-0"
          >
            <Server className="w-4 h-4" />
            <span>Switch Server</span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>

        {/* Offline Songs Toggle Switch (Left / Right) */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#1b1c24] border border-white/10">
          <div>
            <p className="text-sm font-semibold text-white">Save Downloaded Songs Offline</p>
            <p className="text-xs text-slate-400">Store downloaded songs securely in account-scoped offline mode</p>
          </div>
          <button
            onClick={toggleOfflineSave}
            className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 ease-in-out relative flex items-center shrink-0 ${
              saveOffline ? 'bg-cyan-400' : 'bg-white/20'
            }`}
            aria-label="Toggle offline song saving"
          >
            <div
              className={`w-6 h-6 rounded-full bg-black shadow-md transform transition-transform duration-200 ease-in-out ${
                saveOffline ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Jellyfin Server URL</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Server className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://kn.kevx.qzz.io"
                  required
                  className="w-full bg-[#1b1c24] text-white placeholder-slate-500 text-sm rounded-xl pl-10 pr-4 py-3 border border-white/10 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="px-4 py-3 rounded-xl bg-[#1b1c24] hover:bg-[#252631] text-white text-xs font-semibold border border-white/10 transition-all shrink-0"
              >
                {testing ? 'Testing...' : 'Test'}
              </button>
            </div>
            {testResult !== null && (
              <div className={`flex items-center gap-2 text-xs font-medium ${testResult ? 'text-emerald-400' : 'text-amber-400'}`}>
                {testResult ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{testResult ? 'Server is reachable and online' : 'Server unreachable or CORS error'}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-bold text-xs shadow-lg transition-all"
            >
              Save Server Settings
            </button>
            {saved && <span className="text-xs text-emerald-400 font-medium">Settings saved successfully!</span>}
          </div>
        </form>

        <hr className="border-white/10" />

        {/* Account & Session */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white">Session & Account</h3>
          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#1b1c24] border border-white/10">
            <div>
              <p className="text-sm font-semibold text-white">Jellyfin Account</p>
              <p className="text-xs text-slate-400">Manage credentials and authentication token</p>
            </div>
            <button
              onClick={onLogout}
              className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold flex items-center gap-2 transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
