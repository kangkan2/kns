import React from 'react';
import { Play, Download, Check, Star } from 'lucide-react';
import { MediaItem, jellyfinApi } from '../services/jellyfinApi';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onDownload: (item: MediaItem) => void;
  isDownloaded?: boolean;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  onSelect,
  onPlay,
  onDownload,
  isDownloaded
}) => {
  const imageUrl = item.ImageTags?.Primary
    ? jellyfinApi.getImageUrl(item.Id, item.ImageTags.Primary, 'Primary')
    : `${jellyfinApi.getServerUrl()}/Items/${item.Id}/Images/Primary?maxWidth=800&api_key=${jellyfinApi.getAccessToken() || ''}`;

  const formatYear = item.ProductionYear || '';
  const rating = item.CommunityRating ? item.CommunityRating.toFixed(1) : null;

  return (
    <div
      onClick={() => onSelect(item)}
      className="group relative bg-[#171821] rounded-2xl overflow-hidden border border-white/5 hover:border-[#aa5cc3]/50 transition-all duration-300 hover:shadow-xl hover:shadow-purple-900/20 cursor-pointer flex flex-col"
    >
      {/* Poster Image Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
        <img
          src={imageUrl}
          alt={item.Name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={(e) => {
            // Fallback placeholder if image fails to load
            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=600&q=80';
          }}
        />

        {/* Gradient Overlay on Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
          {/* Top Badges */}
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider">
              {item.Type}
            </span>
            {isDownloaded && (
              <span className="p-1.5 rounded-full bg-purple-600 text-white shadow" title="Downloaded for offline">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {/* Center Play Button */}
          <div className="self-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPlay(item);
              }}
              className="w-12 h-12 rounded-full bg-[#aa5cc3] hover:bg-[#9124a3] text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-all"
            >
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </button>
          </div>
        </div>

        {/* Offline Badge Pill when not hovered */}
        {isDownloaded && (
          <div className="absolute top-2 right-2 p-1 rounded-full bg-purple-600/95 text-white shadow lg:hidden">
            <Check className="w-3 h-3" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-1">
        <div>
          <h3 className="font-semibold text-white text-sm line-clamp-1 group-hover:text-[#aa5cc3] transition-colors">
            {item.Name}
          </h3>
          <p className="text-xs text-slate-400">
            {formatYear} {item.SeriesName ? `• ${item.SeriesName}` : ''}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-white/5 text-xs text-slate-400">
          {rating ? (
            <div className="flex items-center gap-1 text-amber-400 font-medium">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{rating}</span>
            </div>
          ) : (
            <span className="text-[11px]">Jellyfin Server</span>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDownload(item);
            }}
            className={`p-1.5 rounded-lg transition-colors ${
              isDownloaded ? 'text-purple-400 bg-purple-500/10' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
            title={isDownloaded ? 'Downloaded' : 'Download for offline'}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
