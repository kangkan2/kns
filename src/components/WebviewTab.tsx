import React, { useState, useRef } from 'react';
import { Download, Settings, WifiOff, Menu, X } from 'lucide-react';
import { jellyfinApi } from '../services/jellyfinApi';
import { offlineStorage } from '../services/offlineStorage';

interface WebviewTabProps {
  serverUrl: string;
  onOpenDownloads: () => void;
  onOpenSettings: () => void;
  downloadsCount: number;
  isOnline: boolean;
}

export const WebviewTab: React.FC<WebviewTabProps> = ({
  serverUrl,
  onOpenDownloads,
  onOpenSettings,
  downloadsCount,
  isOnline
}) => {
  const [iframeError, setIframeError] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const startY = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const endY = e.changedTouches[0].clientY;
    if (endY - startY.current > 70 && window.scrollY <= 5) {
      setShowMenu(true);
    }
  };

  return (
    <div
      className="absolute inset-0 w-full h-full bg-black overflow-hidden relative select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {iframeError || !isOnline ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-5 bg-cover bg-center z-30"
          style={{ backgroundImage: `url('/public/assets/aistudio/xr_c70824b7.jpeg')` }}
        >
          <div className="w-16 h-16 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center text-white shadow-xl backdrop-blur-md">
            <WifiOff className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Offline Mode Active</h3>
            <p className="text-xs text-slate-400">Network connection unavailable</p>
          </div>
          <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
            Switching automatically to offline music & downloads.
          </p>
          <div className="flex flex-col gap-3 w-full max-w-xs pt-2">
            <button
              onClick={onOpenDownloads}
              className="w-full py-3.5 rounded-2xl bg-white text-black font-bold text-sm shadow-xl active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Open Offline Music & Downloads ({downloadsCount})</span>
            </button>
          </div>
        </div>
      ) : (
        <iframe
          src={serverUrl}
          title="Jellyfin Mobile Webview"
          className="w-full h-full border-0 absolute inset-0"
          onError={() => setIframeError(true)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        />
      )}

      {/* Clean Neutral Apple Glass Drawer Menu (No Purple) */}
      {showMenu && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col justify-end transition-opacity duration-300 animate-fade-in">
          <div className="bg-white/15 backdrop-blur-2xl border-t border-white/30 rounded-t-[36px] p-6 space-y-5 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] transform transition-transform duration-300 animate-slide-up">
            <div className="w-12 h-1.5 bg-white/40 rounded-full mx-auto" />

            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white tracking-wider">KNS</h3>
              <button
                onClick={() => setShowMenu(false)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2">
              <button
                onClick={async () => {
                  const itemId = prompt('Enter Jellyfin Song or Media Item ID to download in-app:');
                  if (!itemId || !itemId.trim()) return;
                  try {
                    setShowMenu(false);
                    const item = await jellyfinApi.getItem(itemId.trim());
                    const blob = await jellyfinApi.downloadItemBlob(item.Id);
                    const userId = jellyfinApi.getUserId() || 'guest';
                    await offlineStorage.saveDownload(serverUrl, userId, item, blob, 'ready', 100);
                    alert(`"${item.Name}" downloaded and saved inside the app successfully!`);
                  } catch (err: any) {
                    alert('Failed to download item in-app: ' + (err.message || err));
                  }
                }}
                className="w-full py-4 px-5 rounded-2xl bg-cyan-400 text-black font-bold text-sm flex items-center justify-between active:scale-95 transition-all shadow-lg"
              >
                <div className="flex items-center gap-3.5">
                  <Download className="w-5 h-5 text-black" />
                  <span>Download Song In-App</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenDownloads();
                }}
                className="w-full py-4 px-5 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white font-bold text-sm flex items-center justify-between active:scale-95 transition-all shadow-lg"
              >
                <div className="flex items-center gap-3.5">
                  <Download className="w-5 h-5 text-white" />
                  <span>Offline Music & Downloads</span>
                </div>
                <span className="bg-white text-black text-xs px-2.5 py-0.5 rounded-full font-bold shadow">{downloadsCount}</span>
              </button>



              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenSettings();
                }}
                className="w-full py-4 px-5 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/15 text-white font-semibold text-sm flex items-center justify-between active:scale-95 transition-all shadow"
              >
                <div className="flex items-center gap-3.5">
                  <Settings className="w-5 h-5 text-slate-300" />
                  <span>App Settings</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apple Glass Top Edge Handle for Swipe Menu */}
      <div
        onClick={() => setShowMenu(true)}
        className="absolute top-0 inset-x-0 h-7 z-40 cursor-pointer flex items-start justify-center pt-2"
        title="Pull down to open menu"
      >
        <div className="w-12 h-1 bg-white/40 backdrop-blur-md rounded-full shadow-md hover:bg-white transition-all flex items-center justify-center">
          <Menu className="w-3 h-3 text-white opacity-80" />
        </div>
      </div>
    </div>
  );
};
