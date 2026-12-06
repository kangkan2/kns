import React, { useState, useRef } from 'react';
import { Download, Settings, WifiOff, Menu, X, Music, Search, CheckCircle } from 'lucide-react';
import { jellyfinApi, MediaItem } from '../services/jellyfinApi';
import { offlineStorage } from '../services/offlineStorage';

interface WebviewTabProps {
  serverUrl: string;
  onOpenDownloads: () => void;
  onOpenSettings: () => void;
  onOpenServerMusicLibrary: () => void;
  downloadsCount: number;
  isOnline: boolean;
}

export const WebviewTab: React.FC<WebviewTabProps> = ({
  serverUrl,
  onOpenDownloads,
  onOpenSettings,
  onOpenServerMusicLibrary,
  downloadsCount,
  isOnline
}) => {
  const [iframeError, setIframeError] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [serverSongs, setServerSongs] = useState<MediaItem[]>([]);
  const [downloadQuery, setDownloadQuery] = useState('');
  const [downloadingSongId, setDownloadingSongId] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<any[]>([]);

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

  const openDownloadCatalog = async () => {
    setShowDownloadModal(true);
    try {
      const items = await jellyfinApi.getItems({ includeItemTypes: 'Audio', limit: 50 });
      setServerSongs(items);
      const userId = jellyfinApi.getUserId() || 'guest';
      const dList = await offlineStorage.getAllDownloadsForUser(serverUrl, userId);
      setDownloads(dList);
    } catch (e) {
      console.error(e);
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

      {/* Apple Glass Top Edge Handle for Swipe Menu */}
      <div
        onClick={() => setShowMenu(true)}
        className="absolute top-0 inset-x-0 h-7 z-40 cursor-pointer flex items-start justify-center pt-2"
        title="Pull down or tap to open menu"
      >
        <div className="w-12 h-1 bg-white/40 backdrop-blur-md rounded-full shadow-md hover:bg-white transition-all flex items-center justify-center">
          <Menu className="w-3 h-3 text-white opacity-80" />
        </div>
      </div>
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
                onClick={() => {
                  setShowMenu(false);
                  onOpenServerMusicLibrary();
                }}
                className="w-full py-4 px-5 rounded-2xl bg-cyan-400 text-black font-bold text-sm flex items-center justify-between active:scale-95 transition-all shadow-lg"
              >
                <div className="flex items-center gap-3.5">
                  <Download className="w-5 h-5 text-black" />
                  <span>Server Music Library (In-App Download)</span>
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

      {/* In-App Server Song Download Modal */}
      {showDownloadModal && (
        <div className="absolute inset-0 z-50 bg-[#07080a]/95 backdrop-blur-xl flex flex-col p-4 animate-fade-in text-white space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/15">
            <div className="flex items-center gap-2">
              <Download className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold text-white tracking-tight">Download Songs In-App</h3>
            </div>
            <button
              onClick={() => setShowDownloadModal(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Jellyfin server songs to download in-app..."
              value={downloadQuery}
              onChange={(e) => setDownloadQuery(e.target.value)}
              className="w-full bg-white/10 text-white placeholder-slate-400 text-xs rounded-2xl pl-10 pr-4 py-3 border border-white/20 focus:outline-none focus:border-cyan-400 shadow-inner"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {serverSongs
              .filter(s => s.Name.toLowerCase().includes(downloadQuery.toLowerCase()))
              .map(song => {
                const isDownloaded = downloads.some(d => d.itemId === song.Id);
                const isDownloading = downloadingSongId === song.Id;
                const imageUrl = song.ImageTags?.Primary ? jellyfinApi.getImageUrl(song.Id, song.ImageTags.Primary) : null;

                return (
                  <div key={song.Id} className="bg-white/10 border border-white/15 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-lg">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden border border-white/20 shadow">
                        {imageUrl ? (
                          <img src={imageUrl} alt={song.Name} className="w-full h-full object-cover" />
                        ) : (
                          <Music className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-xs truncate">{song.Name}</h4>
                        <p className="text-[10px] text-slate-300">{(song as any).AlbumArtist || (song as any).Artists?.join(', ') || 'Jellyfin Server'}</p>
                      </div>
                    </div>

                    <button
                      disabled={isDownloaded || isDownloading}
                      onClick={async () => {
                        try {
                          setDownloadingSongId(song.Id);
                          const blob = await jellyfinApi.downloadItemBlob(song.Id);
                          const userId = jellyfinApi.getUserId() || 'guest';
                          await offlineStorage.saveDownload(serverUrl, userId, song, blob, 'ready', 100);
                          const updated = await offlineStorage.getAllDownloadsForUser(serverUrl, userId);
                          setDownloads(updated);
                          alert(`"${song.Name}" downloaded and saved securely in app offline mode!`);
                        } catch (err: any) {
                          alert('Download failed: ' + (err.message || err));
                        } finally {
                          setDownloadingSongId(null);
                        }
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all shadow ${
                        isDownloaded
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : isDownloading
                          ? 'bg-cyan-500/50 text-black cursor-wait'
                          : 'bg-cyan-400 hover:bg-cyan-300 text-black'
                      }`}
                    >
                      {isDownloaded ? 'Downloaded In-App' : isDownloading ? 'Downloading...' : 'Download In-App'}
                    </button>
                  </div>
                );
              })}

            {serverSongs.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-xs">
                Loading server music catalog...
              </div>
            )}
          </div>
        </div>
      )}


    </div>
  );
};
