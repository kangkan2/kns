/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { WebviewTab } from './components/WebviewTab';
import { OfflineDownloadsHub } from './components/OfflineDownloadsHub';
import { SettingsView } from './components/SettingsView';
import { ServerSwitchModal } from './components/ServerSwitchModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { LoginModal } from './components/LoginModal';
import { jellyfinApi, MediaItem } from './services/jellyfinApi';
import { offlineStorage } from './services/offlineStorage';
import { X } from 'lucide-react';

export default function App() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [serverUrl, setServerUrl] = useState<string>(jellyfinApi.getServerUrl());
  const [downloadsCount, setDownloadsCount] = useState<number>(0);
  const [userName, setUserName] = useState<string | undefined>(jellyfinApi.getUserId() ? 'Connected User' : undefined);

  // Modal overlays over fullscreen webview
  const [activeModal, setActiveModal] = useState<'none' | 'downloads' | 'settings' | 'login' | 'serverSwitch'>('none');
  const [playingItem, setPlayingItem] = useState<MediaItem | null>(null);

  // Network listener & server connectivity check
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setActiveModal('downloads');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const checkConn = async () => {
      const ok = await jellyfinApi.pingServer();
      setIsOnline(ok);
      if (!ok && activeModal === 'none') {
        setActiveModal('downloads');
      }
    };

    checkConn();
    const interval = setInterval(checkConn, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [activeModal]);

  const refreshDownloadsInfo = async () => {
    try {
      const currentUserId = jellyfinApi.getUserId() || 'guest';
      const downloads = await offlineStorage.getAllDownloadsForUser(serverUrl, currentUserId);
      const localFiles = await offlineStorage.getAllLocalFiles();
      setDownloadsCount(downloads.length + localFiles.length);
    } catch (e) {
      console.error('Failed to load offline downloads info', e);
    }
  };

  useEffect(() => {
    refreshDownloadsInfo();
  }, [serverUrl]);

  return (
    <div className="fixed inset-0 w-full h-full bg-[#050608] sm:bg-[#0b0c10] text-slate-100 overflow-hidden font-sans flex items-center justify-center">
      <div className="relative w-full h-full sm:max-w-[412px] sm:max-h-[852px] sm:h-[852px] sm:rounded-[48px] sm:border-[10px] sm:border-[#1a1c23] sm:shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden bg-[#0b0c10] flex flex-col">
        {/* Mobile Device Status Bar (Visible on desktop phone frame) */}
        <div className="hidden sm:flex items-center justify-between px-7 pt-3.5 pb-1 text-xs font-semibold text-white/90 select-none z-50 bg-[#0b0c10]/80">
          <span>9:41</span>
          <div className="w-24 h-4 bg-black rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-2.5" />
          <div className="flex items-center gap-1.5">
            <span className="text-[11px]">5G</span>
            <div className="w-5 h-2.5 border border-white/80 rounded-xs p-0.5 flex items-center">
              <div className="w-full h-full bg-white rounded-2xs" />
            </div>
          </div>
        </div>

        {/* Inner App Container */}
        <div className="relative flex-1 w-full h-full overflow-hidden flex flex-col">
          {/* Immersive Fullscreen Webview with swipe menu */}
          <WebviewTab
            serverUrl={serverUrl}
            onOpenDownloads={() => setActiveModal('downloads')}
            onOpenSettings={() => setActiveModal('settings')}
            downloadsCount={downloadsCount}
            isOnline={isOnline}
          />

          {/* Fullscreen Offline Mode / Downloads Hub */}
          {activeModal === 'downloads' && (
            <div className="absolute inset-0 z-50 w-full h-full bg-[#07080a] overflow-y-auto animate-fade-in">
              {/* Top Close Button for Fullscreen Offline Mode */}
              <div className="absolute top-4 right-4 z-50">
                <button
                  onClick={() => setActiveModal('none')}
                  className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                  aria-label="Close offline mode"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <OfflineDownloadsHub
                onPlayMediaItem={(item) => {
                  setActiveModal('none');
                  setPlayingItem(item);
                }}
                onClose={() => setActiveModal('none')}
                serverUrl={serverUrl}
                userId={jellyfinApi.getUserId() || 'guest'}
                userName={userName}
                isOnline={isOnline}
              />
            </div>
          )}

          {/* Settings Modal Overlay */}
          {activeModal === 'settings' && (
            <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-fade-in">
              <div className="relative w-full max-w-sm max-h-[85vh] bg-[#13141b] border border-white/15 rounded-3xl shadow-2xl overflow-y-auto p-6">
                <button
                  onClick={() => setActiveModal('none')}
                  className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-10"
                >
                  <X className="w-4 h-4" />
                </button>

                <SettingsView
                  onLogout={() => {
                    jellyfinApi.clearCredentials();
                    setUserName(undefined);
                    alert('Signed out successfully.');
                  }}
                  onRefresh={() => {
                    setServerUrl(jellyfinApi.getServerUrl());
                  }}
                  onOpenServerSwitch={() => setActiveModal('serverSwitch')}
                />
              </div>
            </div>
          )}

          {/* Server Switch Modal */}
          <ServerSwitchModal
            isOpen={activeModal === 'serverSwitch'}
            onClose={() => setActiveModal('none')}
            onServerChanged={() => {
              setServerUrl(jellyfinApi.getServerUrl());
              setIsOnline(true);
              setActiveModal('none');
              refreshDownloadsInfo();
            }}
          />

          {/* Login Modal */}
          <LoginModal
            isOpen={activeModal === 'login'}
            onClose={() => setActiveModal('none')}
            onLoginSuccess={() => {
              setUserName('Connected User');
              setActiveModal('none');
              refreshDownloadsInfo();
            }}
          />

          {/* Video Player Modal for Offline Downloads */}
          {playingItem && (
            <VideoPlayerModal
              item={playingItem}
              onClose={() => setPlayingItem(null)}
              isOnline={isOnline}
            />
          )}
        </div>

        {/* Mobile Home Indicator (Visible on desktop phone frame) */}
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/40 rounded-full z-50 pointer-events-none hidden sm:block" />
      </div>
    </div>
  );
}
