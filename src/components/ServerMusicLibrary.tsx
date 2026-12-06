import React, { useState, useEffect } from 'react';
import { Download, Play, Music, Search, CheckCircle, ArrowLeft, Loader2, HardDrive } from 'lucide-react';
import { jellyfinApi, MediaItem } from '../services/jellyfinApi';
import { offlineStorage } from '../services/offlineStorage';

interface ServerMusicLibraryProps {
  serverUrl: string;
  userId: string;
  onBack: () => void;
  onOpenDownloads: () => void;
}

export const ServerMusicLibrary: React.FC<ServerMusicLibraryProps> = ({
  serverUrl,
  userId,
  onBack,
  onOpenDownloads
}) => {
  const [songs, setSongs] = useState<MediaItem[]>([]);
  const [downloads, setDownloads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const items = await jellyfinApi.getItems({ includeItemTypes: 'Audio', limit: 100 });
        setSongs(items);
        const dList = await offlineStorage.getAllDownloadsForUser(serverUrl, userId || 'guest');
        setDownloads(dList);
      } catch (e) {
        console.error('Failed to load server music', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [serverUrl, userId]);

  const handleDownloadInApp = async (song: MediaItem) => {
    try {
      setDownloadingId(song.Id);
      const blob = await jellyfinApi.downloadItemBlob(song.Id);
      await offlineStorage.saveDownload(serverUrl, userId || 'guest', song, blob, 'ready', 100);
      const dList = await offlineStorage.getAllDownloadsForUser(serverUrl, userId || 'guest');
      setDownloads(dList);
      alert(`"${song.Name}" downloaded and saved 100% in-app (no browser download)!`);
    } catch (err: any) {
      alert('In-app download failed: ' + (err.message || err));
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredSongs = songs.filter(s => s.Name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="absolute inset-0 z-50 bg-[#07080a] text-white flex flex-col font-sans select-none p-4 space-y-4 animate-fade-in overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/15">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Server Music Library</h2>
            <p className="text-[10px] text-cyan-400">100% In-App Downloads (Never uses browser)</p>
          </div>
        </div>

        <button
          onClick={onOpenDownloads}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15"
        >
          <HardDrive className="w-4 h-4 text-cyan-400" />
          <span>Offline Hub</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search server music..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white/10 text-white placeholder-slate-400 text-xs rounded-2xl pl-11 pr-4 py-3 border border-white/20 focus:outline-none focus:border-cyan-400 shadow-inner"
        />
      </div>

      {/* Content List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            <p className="text-xs text-slate-400">Loading server music library...</p>
          </div>
        ) : (
          filteredSongs.map(song => {
            const isDownloaded = downloads.some(d => d.itemId === song.Id);
            const isDownloading = downloadingId === song.Id;
            const imageUrl = song.ImageTags?.Primary ? jellyfinApi.getImageUrl(song.Id, song.ImageTags.Primary) : null;

            return (
              <div
                key={song.Id}
                className="group bg-white/10 border border-white/15 hover:border-cyan-400/50 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-lg transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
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

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    disabled={isDownloaded || isDownloading}
                    onClick={() => handleDownloadInApp(song)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow ${
                      isDownloaded
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                        : isDownloading
                        ? 'bg-cyan-500/50 text-black cursor-wait'
                        : 'bg-cyan-400 hover:bg-cyan-300 text-black'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {isDownloaded ? 'Downloaded In-App' : isDownloading ? 'Downloading...' : 'Download In-App'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })
        )}

        {!loading && filteredSongs.length === 0 && (
          <div className="p-12 text-center rounded-3xl bg-white/10 border border-white/15 space-y-2">
            <Music className="w-8 h-8 text-cyan-400 mx-auto animate-bounce" />
            <h3 className="text-sm font-bold text-white">No Server Songs Found</h3>
            <p className="text-xs text-slate-300">Check your Jellyfin server connection or search query.</p>
          </div>
        )}
      </div>
    </div>
  );
};
