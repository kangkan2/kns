import React, { useState } from 'react';
import { Search, Wifi, WifiOff, Download, User, Settings, RefreshCw, Server } from 'lucide-react';

interface NavbarProps {
  serverUrl: string;
  isOnline: boolean;
  onRefresh: () => void;
  onOpenDownloads: () => void;
  onOpenSettings: () => void;
  onOpenLogin: () => void;
  downloadsCount: number;
  userName?: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  serverUrl,
  isOnline,
  onRefresh,
  onOpenDownloads,
  onOpenSettings,
  onOpenLogin,
  downloadsCount,
  userName,
  searchQuery,
  onSearchChange,
}) => {
  const [isSearching, setIsSearching] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#0f1015]/90 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between gap-4">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#aa5cc3] to-[#7b2cbf] flex items-center justify-center shadow-lg shadow-purple-900/30">
          <span className="font-black text-white text-xl tracking-wider">KNS</span>
        </div>
        <div>
          <h1 className="font-bold text-white text-lg leading-tight flex items-center gap-2">
            KNS Jellyfin
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
              isOnline ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            }`}>
              {isOnline ? <Wifi className="w-3 h-3 animate-pulse" /> : <WifiOff className="w-3 h-3" />}
              {isOnline ? 'Online' : 'Offline Mode'}
            </span>
          </h1>
          <p className="text-xs text-slate-400 truncate max-w-[200px] sm:max-w-xs flex items-center gap-1">
            <Server className="w-3 h-3 text-purple-400" />
            {serverUrl}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex-1 max-w-md hidden md:block">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search movies, shows, music..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-[#1b1c24] text-white placeholder-slate-400 text-sm rounded-xl pl-10 pr-4 py-2 border border-white/10 focus:outline-none focus:border-[#aa5cc3] transition-colors"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onRefresh}
          title="Refresh Content & Connection"
          className="p-2.5 rounded-xl bg-[#1b1c24] hover:bg-[#252631] text-slate-300 hover:text-white border border-white/10 transition-all flex items-center gap-1.5 text-xs font-medium"
        >
          <RefreshCw className="w-4 h-4" />
          <span className="hidden lg:inline">Sync</span>
        </button>

        <button
          onClick={onOpenDownloads}
          className="relative p-2.5 rounded-xl bg-[#1b1c24] hover:bg-[#252631] text-slate-300 hover:text-white border border-white/10 transition-all flex items-center gap-1.5 text-xs font-medium"
          title="Downloaded Media"
        >
          <Download className="w-4 h-4 text-purple-400" />
          <span className="hidden lg:inline">Downloads</span>
          {downloadsCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-[#aa5cc3] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow">
              {downloadsCount}
            </span>
          )}
        </button>

        <button
          onClick={onOpenSettings}
          className="p-2.5 rounded-xl bg-[#1b1c24] hover:bg-[#252631] text-slate-300 hover:text-white border border-white/10 transition-all"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenLogin}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] hover:opacity-90 text-white font-medium text-xs shadow-md shadow-purple-900/30 transition-all"
        >
          <User className="w-4 h-4" />
          <span className="hidden sm:inline">{userName || 'Sign In'}</span>
        </button>
      </div>
    </header>
  );
};
