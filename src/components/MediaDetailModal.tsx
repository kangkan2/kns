import React from 'react';
import { Play, Download, Check, Star, X, Calendar, Clock, Film } from 'lucide-react';
import { MediaItem, jellyfinApi } from '../services/jellyfinApi';

interface MediaDetailModalProps {
  item: MediaItem | null;
  onClose: () => void;
  onPlay: (item: MediaItem) => void;
  onDownload: (item: MediaItem) => void;
  isDownloaded: boolean;
  downloading: boolean;
  downloadProgress?: number;
}

export const MediaDetailModal: React.FC<MediaDetailModalProps> = ({
  item,
  onClose,
  onPlay,
  onDownload,
  isDownloaded,
  downloading,
  downloadProgress
}) => {
  if (!item) return null;

  const backdropUrl = item.BackdropImageTags?.[0]
    ? jellyfinApi.getImageUrl(item.Id, item.BackdropImageTags[0], 'Backdrop')
    : item.ImageTags?.Primary
    ? jellyfinApi.getImageUrl(item.Id, item.ImageTags.Primary, 'Primary')
    : 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80';

  const posterUrl = item.ImageTags?.Primary
    ? jellyfinApi.getImageUrl(item.Id, item.ImageTags.Primary, 'Primary')
    : 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=600&q=80';

  const hours = item.RunTimeTicks ? Math.floor(item.RunTimeTicks / 36000000000) : 0;
  const minutes = item.RunTimeTicks ? Math.floor((item.RunTimeTicks % 36000000000) / 600000000) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-[#13141b] border border-white/10 rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Backdrop Banner */}
        <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-slate-900">
          <img
            src={backdropUrl}
            alt={item.Name}
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#13141b] via-[#13141b]/40 to-transparent" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-black/60 hover:bg-black text-white backdrop-blur-md border border-white/10 transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Info */}
        <div className="relative px-6 sm:px-8 pb-8 -mt-24 sm:-mt-32 space-y-6">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {/* Poster */}
            <div className="w-36 sm:w-48 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border-2 border-white/10 bg-slate-900 shrink-0 hidden sm:block">
              <img src={posterUrl} alt={item.Name} className="w-full h-full object-cover" />
            </div>

            {/* Title & Metadata */}
            <div className="flex-1 space-y-3 pt-4 sm:pt-16">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#aa5cc3]/20 border border-[#aa5cc3]/30 text-purple-300 text-xs font-bold uppercase">
                  {item.Type}
                </span>
                {item.ProductionYear && (
                  <span className="flex items-center gap-1 text-xs text-slate-300">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {item.ProductionYear}
                  </span>
                )}
                {item.RunTimeTicks && (
                  <span className="flex items-center gap-1 text-xs text-slate-300">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {hours > 0 ? `${hours}h ` : ''}{minutes}m
                  </span>
                )}
                {item.CommunityRating && (
                  <span className="flex items-center gap-1 text-xs text-amber-400 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {item.CommunityRating.toFixed(1)}
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white">{item.Name}</h2>

              <p className="text-slate-300 text-sm leading-relaxed">
                {item.Overview || 'No description available for this media item.'}
              </p>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <button
                  onClick={() => {
                    onPlay(item);
                    onClose();
                  }}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#aa5cc3] to-[#7b2cbf] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-purple-900/40 flex items-center gap-2 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play Media</span>
                </button>

                <button
                  onClick={() => onDownload(item)}
                  disabled={downloading}
                  className={`px-5 py-3 rounded-xl font-semibold text-sm border transition-all flex items-center gap-2 ${
                    isDownloaded
                      ? 'bg-purple-600/20 text-purple-300 border-purple-500/30'
                      : 'bg-[#1b1c24] hover:bg-[#252631] text-white border-white/10'
                  }`}
                >
                  <Download className={`w-4 h-4 ${isDownloaded ? 'text-purple-400' : ''}`} />
                  <span>
                    {downloading
                      ? `Downloading ${downloadProgress ? `${Math.round(downloadProgress)}%` : ''}`
                      : isDownloaded
                      ? 'Downloaded (Offline Ready)'
                      : 'Download for Offline'}
                  </span>
                  {isDownloaded && <Check className="w-4 h-4 text-purple-400 ml-1" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
