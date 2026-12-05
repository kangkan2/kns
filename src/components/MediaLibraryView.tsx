import React, { useState } from 'react';
import { Search, Filter, Film, Tv, Folder } from 'lucide-react';
import { MediaItem } from '../services/jellyfinApi';
import { MediaCard } from './MediaCard';

interface MediaLibraryViewProps {
  title: string;
  items: MediaItem[];
  onSelectItem: (item: MediaItem) => void;
  onPlayItem: (item: MediaItem) => void;
  onDownloadItem: (item: MediaItem) => void;
  downloadedIds: Set<string>;
  typeFilter?: string;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  title,
  items,
  onSelectItem,
  onPlayItem,
  onDownloadItem,
  downloadedIds,
  typeFilter
}) => {
  const [filterType, setFilterType] = useState<string>(typeFilter || 'All');
  const [search, setSearch] = useState('');

  const filteredItems = items.filter((item) => {
    const matchesType = filterType === 'All' || item.Type === filterType;
    const matchesSearch = item.Name.toLowerCase().includes(search.toLowerCase()) ||
      (item.Overview && item.Overview.toLowerCase().includes(search.toLowerCase()));
    return matchesType && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white">{title}</h2>
          <p className="text-xs text-slate-400">Browse and stream media from your Jellyfin server</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Type filter pills */}
          <div className="flex items-center gap-1 bg-[#171821] p-1 rounded-xl border border-white/10">
            {['All', 'Movie', 'Series', 'Episode'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterType === type
                    ? 'bg-[#aa5cc3] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredItems.map((item) => (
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
      ) : (
        <div className="p-16 rounded-3xl bg-[#171821] border border-white/10 text-center space-y-3">
          <Film className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-white">No media found</h3>
          <p className="text-xs text-slate-400">Try adjusting your search or library filter.</p>
        </div>
      )}
    </div>
  );
};
