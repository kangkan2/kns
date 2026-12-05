import React from 'react';
import { Globe, Download, Settings, HardDrive } from 'lucide-react';
import { NavTab } from '../types';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  downloadsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, downloadsCount }) => {
  const navItems = [
    { id: 'webview' as NavTab, label: 'KNS Webview', icon: Globe },
    { id: 'downloads' as NavTab, label: 'Downloads', icon: Download, badge: downloadsCount },
    { id: 'settings' as NavTab, label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-[#0f1015] border-r border-white/10 flex flex-col hidden lg:flex shrink-0 min-h-[calc(100vh-65px)]">
      <div className="p-4 space-y-1.5 flex-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          KNS Client
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id || (item.id === 'webview' && (currentTab === 'home' || currentTab === 'movies' || currentTab === 'shows'));
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-medium text-sm transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#aa5cc3]/20 to-transparent text-white border-l-4 border-[#aa5cc3] shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#aa5cc3]' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="bg-[#aa5cc3]/30 text-purple-300 text-xs px-2 py-0.5 rounded-full font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Storage info card */}
      <div className="p-4 m-3 rounded-2xl bg-[#171821] border border-white/10 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
          <HardDrive className="w-4 h-4 text-[#aa5cc3]" />
          <span>Offline Webview Support</span>
        </div>
        <p className="text-[11px] text-slate-400">
          Switches automatically to offline downloads when network is unavailable.
        </p>
      </div>
    </aside>
  );
};
