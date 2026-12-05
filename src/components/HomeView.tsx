import React from 'react';
import { Play, Download, Sparkles, Film, Tv } from 'lucide-react';
import { MediaItem, jellyfinApi } from '../services/jellyfinApi';
import { MediaCard } from './MediaCard';

interface HomeViewProps {
  items: MediaItem[];
  onSelectItem: (item: MediaItem) => void;
  onPlayItem: (item: MediaItem) => void;
  onDownloadItem: (item: MediaItem) => void;
  downloadedIds: Set<string>;
  isOnline: boolean;
  serverUrl: string;
}

export const HomeView: React.FC<HomeViewProps> = ({
  items,
  onSelectItem,
  onPlayItem,
  onDownloadItem,
  downloadedIds,
  isOnline,
  serverUrl
}) => {
  const featuredItem = items.length > 0 ? items[0] : null;
  const movies = items.filter(i => i.Type === 'Movie');
  const shows = items.filter(i => i.Type === 'Series' || i.Type === 'Episode');

  const backdropUrl = featuredItem?.BackdropImageTags?.[0]
    ? jellyfinApi.getImageUrl(featuredItem.Id, featuredItem.BackdropImageTags[0], 'Backdrop')
    : featuredItem?.ImageTags?.Primary
    ? jellyfinApi.getImageUrl(featuredItem.Id, featuredItem.ImageTags.Primary, 'Primary')
    : 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1600&q=80';

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Featured Banner */}
      {featuredItem ? (
        <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#13141b]">
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f1015] via-[#0f1015]/80 to-transparent z-10" />
          <img
            src={backdropUrl}
            alt={featuredItem.Name}
            className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay"
          />

          <div className="relative z-20 p-6 sm:p-10 lg:p-12 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#aa5cc3]/20 border border-[#aa5cc3]/30 text-purple-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Connected to {serverUrl}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
              {featuredItem.Name}
            </h2>

            <p className="text-slate-300 text-sm sm:text-base line-clamp-3 leading-relaxed">
              {featuredItem.Overview || 'Explore your Jellyfin server media with KNS Client.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onPlayItem(featuredItem)}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] hover:opacity-90 text-white font-bold text-sm shadow-lg shadow-purple-900/40 flex items-center gap-2 transition-all transform hover:scale-105"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Now</span>
              </button>

              <button
                onClick={() => onSelectItem(featuredItem)}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm border border-white/10 transition-all"
              >
                More Info
              </button>

              <button
                onClick={() => onDownloadItem(featuredItem)}
                className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm border border-white/10 transition-all flex items-center gap-2"
              >
                <Download className="w-4 h-4 text-purple-400" />
                <span>{downloadedIds.has(featuredItem.Id) ? 'Downloaded' : 'Download'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-16 rounded-3xl bg-[#171821] border border-white/10 text-center space-y-4">
          <Film className="w-12 h-12 text-[#aa5cc3] mx-auto animate-bounce" />
          <h2 className="text-xl font-bold text-white">Connected to {serverUrl}</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {isOnline
              ? 'Please click "Sign In" in the top right to authenticate with your Jellyfin username and password to load your server library.'
              : 'You are currently offline. Check your downloaded media tab for offline playback.'}
          </p>
        </div>
      )}

      {/* Movies Section */}
      {movies.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-[#aa5cc3]" />
              <span>Movies Library</span>
            </h3>
            <span className="text-xs text-slate-400">{movies.length} items</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {movies.map((item) => (
              <MediaCard
                key={item.Id}
                item={item}
                onSelect={onSelectItem}
                onPlay={onPlayItem}
                onDownload={onDownloadItem}
                isDownloaded={downloadedIds.has(item.Id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* TV Shows Section */}
      {shows.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Tv className="w-5 h-5 text-[#aa5cc3]" />
              <span>TV Shows & Episodes</span>
            </h3>
            <span className="text-xs text-slate-400">{shows.length} items</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {shows.map((item) => (
              <MediaCard
                key={item.Id}
                item={item}
                onSelect={onSelectItem}
                onPlay={onPlayItem}
                onDownload={onDownloadItem}
                isDownloaded={downloadedIds.has(item.Id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
