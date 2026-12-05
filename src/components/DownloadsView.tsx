import React, { useState, useEffect } from 'react';
import { Download, Trash2, Play, HardDrive, Film, Music, Tv, RefreshCw, AlertTriangle, CheckCircle, Clock, MoreVertical, X, ShieldCheck } from 'lucide-react';
import { AccountScopedDownload, offlineStorage } from '../services/offlineStorage';
import { MediaItem, jellyfinApi } from '../services/jellyfinApi';

interface DownloadsViewProps {
  onPlay: (item: MediaItem) => void;
  serverUrl: string;
  userId: string;
  userName?: string;
  isOnline: boolean;
}

type FilterTab = 'All' | 'Music' | 'Movies' | 'Episodes';

export const DownloadsView: React.FC<DownloadsViewProps> = ({
  onPlay,
  serverUrl,
  userId,
  userName,
  isOnline
}) => {
  const [downloads, setDownloads] = useState<AccountScopedDownload[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadDownloads = async () => {
    setLoading(true);
    try {
      const list = await offlineStorage.getAllDownloadsForUser(serverUrl, userId || 'guest');
      setDownloads(list);
    } catch (e) {
      console.error('Failed to load downloads for account', e);
      setDownloads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDownloads();
  }, [serverUrl, userId]);

  const handleRetry = async (d: AccountScopedDownload) => {
    try {
      await offlineStorage.saveDownload(serverUrl, userId || 'guest', d.item, d.blob, 'downloading', 50);
      await loadDownloads();
      // Simulate completion test
      setTimeout(async () => {
        await offlineStorage.saveDownload(serverUrl, userId || 'guest', d.item, d.blob, 'ready', 100);
        loadDownloads();
      }, 1500);
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmRemove = async (itemId: string) => {
    try {
      await offlineStorage.removeDownload(serverUrl, userId || 'guest', itemId);
      setConfirmDeleteId(null);
      setActionMenuId(null);
      await loadDownloads();
    } catch (e) {
      console.error('Failed to remove download', e);
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 MB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const totalStorage = downloads.reduce((acc, d) => acc + (d.size || 0), 0);

  const filteredDownloads = downloads.filter((d) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Music') return d.item.Type === 'Audio';
    if (activeFilter === 'Movies') return d.item.Type === 'Movie';
    if (activeFilter === 'Episodes') return d.item.Type === 'Episode' || d.item.Type === 'Series';
    return true;
  });

  return (
    <div className="space-y-5 pb-24 max-w-2xl mx-auto px-1 sm:px-4">
      {/* Header & Account Scoping Badge */}
      <div className="flex flex-col gap-2 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight">Downloads</h2>
            <p className="text-xs text-slate-400">Offline media for {userName || 'Current Account'}</p>
          </div>
          <div className="px-3 py-1.5 rounded-2xl bg-[#171821] border border-white/10 text-xs font-medium text-slate-300 flex items-center gap-2 shadow-inner">
            <HardDrive className="w-4 h-4 text-[#aa5cc3]" />
            <span>{formatSize(totalStorage)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-purple-300 bg-purple-950/30 border border-purple-500/20 px-3 py-1.5 rounded-xl">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span>Account-Scoped & Secure (Server + User isolated)</span>
        </div>
      </div>

      {/* Filter Tabs (All, Music, Movies, Episodes) */}
      <div className="flex items-center gap-1.5 bg-[#171821] p-1 rounded-2xl border border-white/10 overflow-x-auto no-scrollbar">
        {(['All', 'Music', 'Movies', 'Episodes'] as FilterTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`flex-1 min-w-[70px] py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeFilter === tab
                ? 'bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Downloads List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading offline downloads...</div>
      ) : filteredDownloads.length > 0 ? (
        <div className="space-y-3">
          {filteredDownloads.map((d) => {
            const isReady = d.status === 'ready';
            const isDownloading = d.status === 'downloading';
            const isFailed = d.status === 'failed';
            const posterUrl = d.item.ImageTags?.Primary
              ? jellyfinApi.getImageUrl(d.item.Id, d.item.ImageTags.Primary, 'Primary')
              : 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=300&q=80';

            return (
              <div
                key={d.itemId}
                className="group relative bg-[#171821] border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:border-purple-500/40 transition-all shadow-md"
              >
                {/* Artwork & Info */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative w-14 sm:w-16 aspect-[2/3] rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-white/10">
                    <img src={posterUrl} alt={d.item.Name} className="w-full h-full object-cover" />
                    {isReady && (
                      <div className="absolute inset-0 bg-purple-950/40 backdrop-blur-[2px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onPlay(d.item)}
                          className="w-10 h-10 rounded-full bg-[#aa5cc3] text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                          aria-label={`Play ${d.item.Name}`}
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h3 className="font-bold text-white text-sm truncate">{d.item.Name}</h3>
                    <p className="text-xs text-slate-400 truncate">
                      {d.item.ProductionYear || ''} {d.item.SeriesName ? `• ${d.item.SeriesName}` : ''} • {formatSize(d.size)}
                    </p>

                    {/* Status Badge */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {isReady && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                          <CheckCircle className="w-3 h-3" />
                          Ready offline
                        </span>
                      )}
                      {isDownloading && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                          <Clock className="w-3 h-3 animate-spin" />
                          Downloading ({d.progress || 0}%)
                        </span>
                      )}
                      {isFailed && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold border border-red-500/30">
                          <AlertTriangle className="w-3 h-3" />
                          Failed
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions (Play button + Action Menu) */}
                <div className="flex items-center gap-2 shrink-0">
                  {isReady && (
                    <button
                      onClick={() => onPlay(d.item)}
                      className="min-h-[44px] min-w-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] text-white font-bold text-xs shadow-lg flex items-center gap-1.5 active:scale-95 transition-transform"
                      aria-label={`Play ${d.item.Name}`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span className="hidden sm:inline">Play</span>
                    </button>
                  )}

                  {/* Action Menu (Three dots) */}
                  <div className="relative">
                    <button
                      onClick={() => setActionMenuId(actionMenuId === d.itemId ? null : d.itemId)}
                      className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors flex items-center justify-center"
                      aria-label="Action menu"
                    >
                      <MoreVertical className="w-5 h-5" />
                    </button>

                    {actionMenuId === d.itemId && (
                      <div className="absolute right-0 top-12 z-50 w-44 bg-[#1b1c24] border border-white/15 rounded-2xl shadow-2xl py-1.5 animate-fade-in">
                        {isFailed && (
                          <button
                            onClick={() => {
                              setActionMenuId(null);
                              handleRetry(d);
                            }}
                            className="w-full text-left px-4 py-3 text-xs font-semibold text-purple-300 hover:bg-white/5 flex items-center gap-2"
                          >
                            <RefreshCw className="w-4 h-4" />
                            <span>Retry Download</span>
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setActionMenuId(null);
                            setConfirmDeleteId(d.itemId);
                          }}
                          className="w-full text-left px-4 py-3 text-xs font-semibold text-red-400 hover:bg-white/5 flex items-center gap-2"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Remove Download</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 rounded-3xl bg-[#171821] border border-white/10 text-center space-y-3">
          <Download className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-white">No downloads found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {isOnline
              ? 'Browse your Jellyfin media and tap Download to save items for offline viewing.'
              : 'You are offline and no downloaded media matches this filter.'}
          </p>
        </div>
      )}

      {/* Confirmation Modal for Removal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-[#13141b] border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Remove Download?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This deletes only the downloaded copy from this device. The original file on your Jellyfin server remains untouched.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirmRemove(confirmDeleteId)}
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-lg transition-colors"
              >
                Remove Copy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
