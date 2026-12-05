import React, { useState, useEffect, useRef } from 'react';
import { Download, Trash2, Play, Pause, SkipForward, HardDrive, Film, Music, Plus, CheckCircle, Radio, Search, Home, Library as LibraryIcon, Bell, X, ShieldCheck, FolderPlus, ArrowLeft, AlertTriangle, Server } from 'lucide-react';
import { AccountScopedDownload, LocalImportedFile, UserPlaylist, offlineStorage } from '../services/offlineStorage';
import { MediaItem, jellyfinApi } from '../services/jellyfinApi';

interface OfflineDownloadsHubProps {
  onPlayMediaItem: (item: MediaItem) => void;
  onClose: () => void;
  serverUrl: string;
  userId: string;
  userName?: string;
  isOnline: boolean;
}

export const OfflineDownloadsHub: React.FC<OfflineDownloadsHubProps> = ({
  onPlayMediaItem,
  onClose,
  serverUrl,
  userId,
  userName,
  isOnline
}) => {
  const [downloads, setDownloads] = useState<AccountScopedDownload[]>([]);
  const [localFiles, setLocalFiles] = useState<LocalImportedFile[]>([]);
  const [serverSongs, setServerSongs] = useState<MediaItem[]>([]);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'Songs' | 'Server Songs' | 'Playlists'>('Songs');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingSongId, setDownloadingSongId] = useState<string | null>(null);

  // Playlist view modal state
  const [selectedPlaylist, setSelectedPlaylist] = useState<UserPlaylist | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showCreatePlaylistModal, setShowCreatePlaylistModal] = useState(false);
  const [addToPlaylistSongId, setAddToPlaylistSongId] = useState<string | null>(null);

  // Confirmation Delete Modals state
  const [songToDeleteId, setSongToDeleteId] = useState<string | null>(null);
  const [playlistToDeleteId, setPlaylistToDeleteId] = useState<string | null>(null);

  // Dedicated Music Player State
  const [activeAudioIndex, setActiveAudioIndex] = useState<number>(0);
  const [activeQueue, setActiveQueue] = useState<LocalImportedFile[]>([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const currentBlobUrlRef = useRef<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const dList = await offlineStorage.getAllDownloadsForUser(serverUrl, userId || 'guest');
      const lList = await offlineStorage.getAllLocalFiles();
      const pList = await offlineStorage.getAllPlaylists();
      setDownloads(dList);
      setLocalFiles(lList);
      setPlaylists(pList);

      if (isOnline) {
        try {
          const sSongs = await jellyfinApi.getItems({ includeItemTypes: 'Audio', limit: 100 });
          setServerSongs(sSongs);
        } catch (err) {
          console.warn('Failed to load server songs', err);
        }
      }

      if (selectedPlaylist) {
        const updatedPl = pList.find(p => p.id === selectedPlaylist.id);
        if (updatedPl) setSelectedPlaylist(updatedPl);
      }
    } catch (e) {
      console.error('Failed to load offline storage', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadServerSong = async (item: MediaItem) => {
    try {
      setDownloadingSongId(item.Id);
      const blob = await jellyfinApi.downloadItemBlob(item.Id);
      const currentUserId = userId || jellyfinApi.getUserId() || 'guest';
      await offlineStorage.saveDownload(serverUrl, currentUserId, item, blob, 'ready', 100);
      await loadData();
      alert(`"${item.Name}" downloaded successfully!`);
    } catch (err: any) {
      console.error('Download error on Android:', err);
      alert('Download failed. Please check network connection on Android.');
    } finally {
      setDownloadingSongId(null);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
      }
    };
  }, [serverUrl, userId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      for (let i = 0; i < files.length; i++) {
        await offlineStorage.saveLocalFile(files[i]);
      }
      await loadData();
    } catch (err: any) {
      console.warn('File import warning:', err);
    }
  };

  const confirmDeleteSong = async () => {
    if (!songToDeleteId) return;
    const id = songToDeleteId;
    if (id.startsWith('jellyfin-')) {
      const itemId = id.replace('jellyfin-', '');
      await offlineStorage.removeDownload(itemId, serverUrl, userId || 'guest');
    } else {
      await offlineStorage.removeLocalFile(id);
    }

    const allPls = await offlineStorage.getAllPlaylists();
    for (const pl of allPls) {
      if (pl.songIds.includes(id)) {
        pl.songIds = pl.songIds.filter(sId => sId !== id);
        await offlineStorage.updatePlaylist(pl);
      }
    }

    if (activeQueue[activeAudioIndex]?.id === id) {
      if (audioRef.current) audioRef.current.pause();
      setActiveQueue([]);
      setIsPlayingAudio(false);
    }

    setSongToDeleteId(null);
    await loadData();
  };

  const confirmDeletePlaylist = async () => {
    if (!playlistToDeleteId) return;
    const id = playlistToDeleteId;
    await offlineStorage.deletePlaylist(id);
    if (selectedPlaylist?.id === id) setSelectedPlaylist(null);
    setPlaylistToDeleteId(null);
    await loadData();
  };

  // Robust Single-Click Instant Play
  const handlePlaySong = (list: LocalImportedFile[], startIndex = 0, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (list.length === 0) return;
    setActiveQueue(list);
    setActiveAudioIndex(startIndex);
    const file = list[startIndex];

    if (currentBlobUrlRef.current) {
      URL.revokeObjectURL(currentBlobUrlRef.current);
    }
    const url = URL.createObjectURL(file.blob);
    currentBlobUrlRef.current = url;
    setIsPlayingAudio(true);

    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.load();
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          setIsPlayingAudio(true);
        }).catch((err) => {
          console.warn('Audio play error:', err);
          setIsPlayingAudio(false);
        });
      }
    }
  };

  const togglePlayAudio = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!audioRef.current) return;
    if (isPlayingAudio) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioRef.current.play().then(() => {
        setIsPlayingAudio(true);
      }).catch((err) => {
        console.warn('Audio play error:', err);
        setIsPlayingAudio(false);
      });
      setIsPlayingAudio(true);
    }
  };

  const handleNextSong = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (activeQueue.length === 0) return;
    const nextIdx = (activeAudioIndex + 1) % activeQueue.length;
    setActiveAudioIndex(nextIdx);
    const file = activeQueue[nextIdx];

    if (currentBlobUrlRef.current) {
      URL.revokeObjectURL(currentBlobUrlRef.current);
    }
    const url = URL.createObjectURL(file.blob);
    currentBlobUrlRef.current = url;
    setIsPlayingAudio(true);

    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.load();
      audioRef.current.play().then(() => {
        setIsPlayingAudio(true);
      }).catch((err) => {
        console.warn('Audio play error:', err);
        setIsPlayingAudio(false);
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleClosePlayer = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlayingAudio(false);
    setActiveQueue([]);
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    await offlineStorage.createPlaylist(newPlaylistName.trim());
    setNewPlaylistName('');
    setShowCreatePlaylistModal(false);
    await loadData();
  };

  const handleAddSongToPlaylist = async (playlistId: string, songId: string) => {
    const allPls = await offlineStorage.getAllPlaylists();
    const pl = allPls.find(p => p.id === playlistId);
    if (!pl) return;
    if (!pl.songIds.includes(songId)) {
      pl.songIds.push(songId);
      await offlineStorage.updatePlaylist(pl);
      await loadData();
      alert('Song added to playlist!');
    } else {
      alert('Song is already in this playlist.');
    }
    setAddToPlaylistSongId(null);
  };

  const handleRemoveSongFromPlaylist = async (playlistId: string, songId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const allPls = await offlineStorage.getAllPlaylists();
    const pl = allPls.find(p => p.id === playlistId);
    if (!pl) return;
    pl.songIds = pl.songIds.filter(id => id !== songId);
    await offlineStorage.updatePlaylist(pl);
    await loadData();
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  const formatSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 MB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const jellyfinTracks: LocalImportedFile[] = downloads.map(d => ({
    id: `jellyfin-${d.itemId}`,
    name: d.item.Name,
    title: d.item.Name,
    artist: (d.item as any).AlbumArtist || (d.item as any).Artists?.join(', ') || 'Jellyfin Server',
    type: 'audio',
    blob: d.blob,
    size: d.size,
    importedAt: d.downloadedAt,
    coverUrl: d.item.ImageTags?.Primary ? jellyfinApi.getImageUrl(d.item.Id, d.item.ImageTags.Primary) : undefined
  }));

  const allLibrarySongs = [...localFiles, ...jellyfinTracks];
  const filteredSongs = allLibrarySongs.filter(f => (f.title || f.name).toLowerCase().includes(searchQuery.toLowerCase()));
  const currentSong = activeQueue[activeAudioIndex] || null;

  return (
    <div
      className="min-h-full text-white flex flex-col font-sans select-none pb-32 pt-4 px-4 space-y-5 relative bg-cover bg-center"
      style={{ backgroundImage: `url('/public/assets/aistudio/xr_c70824b7.jpeg')` }}
    >
      <div className="relative z-10 flex-1 flex flex-col space-y-5">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
          <input
            type="text"
            placeholder="Search downloaded songs and playlists..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 text-white placeholder-slate-300 text-xs rounded-2xl pl-11 pr-4 py-3 border border-white/20 focus:outline-none focus:border-cyan-400 transition-colors shadow-inner"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Pills Row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['Songs', 'Server Songs', 'Playlists'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => {
                setActiveFilter(filter);
                setSelectedPlaylist(null);
              }}
              className={`px-5 py-2 rounded-full text-xs font-bold shrink-0 transition-all ${
                activeFilter === filter
                  ? 'bg-white text-black shadow-lg'
                  : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 space-y-6 overflow-y-auto">
          {/* Songs Tab */}
          {activeFilter === 'Songs' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white tracking-tight">Songs & Audio Library</h2>
                <label className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-black font-bold text-xs cursor-pointer shadow-lg transition-all">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Import MP3</span>
                  <input type="file" multiple accept="audio/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="space-y-2">
                {filteredSongs.map((file, idx) => (
                  <div
                    key={file.id}
                    onClick={() => handlePlaySong(filteredSongs, idx)}
                    className="group bg-white/10 border border-white/15 hover:border-cyan-400/50 rounded-2xl p-3 flex items-center justify-between gap-3 cursor-pointer shadow-lg transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 shadow border border-white/20 bg-slate-800 flex items-center justify-center">
                        {file.coverUrl ? (
                          <img src={file.coverUrl} alt={file.title || file.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-600 to-indigo-800 flex items-center justify-center">
                            <Music className="w-5 h-5 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-xs truncate group-hover:text-cyan-400 transition-colors">{file.title || file.name}</h4>
                        <p className="text-[10px] text-slate-300">{file.artist || 'Unknown Artist'} • {formatSize(file.size)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setAddToPlaylistSongId(file.id);
                        }}
                        className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[10px] font-semibold"
                        title="Add to playlist"
                      >
                        + Playlist
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSongToDeleteId(file.id);
                        }}
                        className="p-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30"
                        title="Delete song"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {filteredSongs.length === 0 && (
                  <div className="p-12 text-center rounded-3xl bg-white/10 border border-white/15 space-y-2 shadow-xl">
                    <Music className="w-8 h-8 text-cyan-400 mx-auto animate-bounce" />
                    <h3 className="text-sm font-bold text-white">No Songs Found</h3>
                    <p className="text-xs text-slate-300">Download Jellyfin songs or import local MP3 files to play them here.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Server Songs Tab */}
          {activeFilter === 'Server Songs' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white tracking-tight">Jellyfin Server Songs</h2>
                <p className="text-xs text-slate-400">{serverSongs.length} available online</p>
              </div>

              <div className="space-y-2">
                {serverSongs
                  .filter(s => s.Name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((song) => {
                    const isAlreadyDownloaded = downloads.some(d => d.itemId === song.Id);
                    const isDownloading = downloadingSongId === song.Id;
                    const imageUrl = song.ImageTags?.Primary ? jellyfinApi.getImageUrl(song.Id, song.ImageTags.Primary) : null;

                    return (
                      <div
                        key={song.Id}
                        className="group bg-white/10 border border-white/15 hover:border-cyan-400/50 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-lg transition-all"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 shadow border border-white/20 bg-slate-800 flex items-center justify-center">
                            {imageUrl ? (
                              <img src={imageUrl} alt={song.Name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-purple-600 to-indigo-800 flex items-center justify-center">
                                <Music className="w-5 h-5 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-white text-xs truncate">{song.Name}</h4>
                            <p className="text-[10px] text-slate-300">{(song as any).AlbumArtist || (song as any).Artists?.join(', ') || 'Jellyfin Server'}</p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          <button
                            onClick={() => handleDownloadServerSong(song)}
                            disabled={isAlreadyDownloaded || isDownloading}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow ${
                              isAlreadyDownloaded
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                                : isDownloading
                                ? 'bg-cyan-500/50 text-black cursor-wait'
                                : 'bg-cyan-400 hover:bg-cyan-300 text-black'
                            }`}
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {isAlreadyDownloaded ? 'Saved In-App' : isDownloading ? 'Downloading...' : 'Download In-App'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {serverSongs.length === 0 && (
                  <div className="p-12 text-center rounded-3xl bg-white/10 border border-white/15 space-y-2 shadow-xl">
                    <Music className="w-8 h-8 text-cyan-400 mx-auto animate-bounce" />
                    <h3 className="text-sm font-bold text-white">No Server Songs Found</h3>
                    <p className="text-xs text-slate-300">Ensure you are connected to your Jellyfin server to browse and download songs in-app.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Playlists Tab */}
          {activeFilter === 'Playlists' && !selectedPlaylist && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white tracking-tight">Playlists</h2>
                <button
                  onClick={() => setShowCreatePlaylistModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-black font-bold text-xs shadow-lg transition-all"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Create Playlist</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {playlists.map((pl) => (
                  <div
                    key={pl.id}
                    onClick={() => setSelectedPlaylist(pl)}
                    className="group bg-white/10 rounded-2xl overflow-hidden border border-white/15 hover:border-cyan-400/50 transition-all cursor-pointer shadow-xl p-4 flex flex-col justify-between gap-4 relative"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center shadow">
                        <Music className="w-6 h-6 text-white" />
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPlaylistToDeleteId(pl.id);
                        }}
                        className="p-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30"
                        title="Delete playlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm truncate">{pl.name}</h3>
                      <p className="text-[10px] text-slate-300">{pl.songIds.length} songs</p>
                    </div>
                  </div>
                ))}
              </div>

              {playlists.length === 0 && (
                <div className="p-12 text-center rounded-3xl bg-white/10 border border-white/15 space-y-2 shadow-xl">
                  <FolderPlus className="w-8 h-8 text-cyan-400 mx-auto animate-bounce" />
                  <h3 className="text-sm font-bold text-white">No Playlists Yet</h3>
                  <p className="text-xs text-slate-300">Create custom offline playlists to organize your songs.</p>
                </div>
              )}
            </div>
          )}

          {/* Selected Playlist Menu View */}
          {activeFilter === 'Playlists' && selectedPlaylist && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setSelectedPlaylist(null)}
                  className="flex items-center gap-1.5 text-xs text-slate-200 hover:text-white"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Playlists</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlaylistToDeleteId(selectedPlaylist.id);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold"
                >
                  Delete Playlist
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-black text-white">{selectedPlaylist.name}</h2>
                <p className="text-xs text-slate-300">{selectedPlaylist.songIds.length} songs in this playlist</p>
              </div>

              <div className="space-y-2">
                {allLibrarySongs
                  .filter(f => selectedPlaylist.songIds.includes(f.id))
                  .map((file, idx) => (
                    <div
                      key={file.id}
                      onClick={() => handlePlaySong(allLibrarySongs.filter(f => selectedPlaylist.songIds.includes(f.id)), idx)}
                      className="group bg-white/10 border border-white/15 rounded-2xl p-3 flex items-center justify-between gap-3 cursor-pointer shadow-lg"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/20 bg-slate-800 flex items-center justify-center">
                          {file.coverUrl ? (
                            <img src={file.coverUrl} alt={file.title || file.name} className="w-full h-full object-cover" />
                          ) : (
                            <Music className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-white text-xs truncate">{file.title || file.name}</h4>
                          <p className="text-[10px] text-slate-300">{file.artist || 'Unknown Artist'}</p>
                        </div>
                      </div>

                      <button
                        onClick={(e) => handleRemoveSongFromPlaylist(selectedPlaylist.id, file.id, e)}
                        className="p-2 text-red-300 hover:bg-red-500/20 rounded-xl"
                        title="Remove from playlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Create Playlist Modal */}
        {showCreatePlaylistModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-fade-in">
            <form onSubmit={handleCreatePlaylist} className="w-full max-w-sm bg-[#12131b] border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">Create New Playlist</h3>
              <input
                type="text"
                placeholder="Playlist name (e.g. Workout, Chill)"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                required
                className="w-full bg-white/10 text-white placeholder-slate-400 text-sm rounded-xl px-4 py-3 border border-white/20 focus:outline-none focus:border-cyan-400"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreatePlaylistModal(false)}
                  className="flex-1 py-3 rounded-xl bg-white/10 text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-cyan-400 text-black font-bold text-xs shadow"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Song Delete Confirmation Modal */}
        {songToDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-fade-in">
            <div className="w-full max-w-sm bg-[#12131b] border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 className="text-base font-bold text-white">Delete Song?</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to delete this downloaded song? This action cannot be undone.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setSongToDeleteId(null)}
                  className="flex-1 py-3 rounded-xl bg-white/10 text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteSong}
                  className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Playlist Delete Confirmation Modal */}
        {playlistToDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-fade-in">
            <div className="w-full max-w-sm bg-[#12131b] border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 className="text-base font-bold text-white">Delete Playlist?</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to delete this playlist? The songs inside will remain in your library.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setPlaylistToDeleteId(null)}
                  className="flex-1 py-3 rounded-xl bg-white/10 text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeletePlaylist}
                  className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add to Playlist Selector Modal */}
        {addToPlaylistSongId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-fade-in">
            <div className="w-full max-w-sm bg-[#12131b] border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">Add Song to Playlist</h3>
              {playlists.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => handleAddSongToPlaylist(pl.id, addToPlaylistSongId)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center justify-between"
                    >
                      <span>{pl.name}</span>
                      <span className="text-[10px] text-slate-300">{pl.songIds.length} songs</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-300 text-center py-4">No playlists created yet.</p>
              )}
              <button
                onClick={() => setAddToPlaylistSongId(null)}
                className="w-full py-3 rounded-xl bg-white/10 text-white text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Persistent Audio Element always mounted */}
        <audio
          ref={audioRef}
          onTimeUpdate={() => {
            if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
          }}
          onLoadedMetadata={() => {
            if (audioRef.current) setDuration(audioRef.current.duration);
          }}
          onEnded={() => handleNextSong()}
          className="hidden"
        />

        {/* Persistent Now Playing Mini Player Bar with Cover Photo */}
        {currentSong && (
          <div className="fixed bottom-4 inset-x-3 z-40 bg-white/15 backdrop-blur-2xl border border-white/30 rounded-3xl p-3.5 shadow-[0_8px_32px_rgba(0,0,0,0.4)] flex flex-col gap-2.5">
            {/* Scrub bar */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-300 font-mono">{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <span className="text-[10px] text-slate-300 font-mono">{formatTime(duration)}</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/20 bg-slate-800 flex items-center justify-center">
                  {currentSong.coverUrl && currentSong.coverUrl.startsWith('data:') ? (
                    <img src={currentSong.coverUrl} alt={currentSong.title || currentSong.name} className="w-full h-full object-cover" />
                  ) : (
                    <Music className="w-5 h-5 text-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-white text-xs truncate">{currentSong.title || currentSong.name}</h4>
                  <p className="text-[10px] text-cyan-300">{currentSong.artist || 'Offline Audio'}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={togglePlayAudio}
                  className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center shadow hover:opacity-90 active:scale-95 transition-transform"
                  aria-label={isPlayingAudio ? 'Pause' : 'Play'}
                >
                  {isPlayingAudio ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>

                <button
                  onClick={handleNextSong}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shadow transition-transform"
                  aria-label="Next song"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  onClick={handleClosePlayer}
                  className="p-2 text-slate-300 hover:text-white"
                  aria-label="Close player"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
