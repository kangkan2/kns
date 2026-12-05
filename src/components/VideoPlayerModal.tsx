import React, { useRef, useEffect, useState } from 'react';
import { X, Play, Pause, Volume2, VolumeX, Maximize, RotateCcw, RotateCw } from 'lucide-react';
import { MediaItem, jellyfinApi } from '../services/jellyfinApi';
import { offlineStorage } from '../services/offlineStorage';

interface VideoPlayerModalProps {
  item: MediaItem | null;
  onClose: () => void;
  isOnline: boolean;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ item, onClose, isOnline }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string>('');
  const [loadingMedia, setLoadingMedia] = useState(true);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!item) return;

    let isMounted = true;
    async function loadSource() {
      setLoadingMedia(true);
      try {
        const downloaded = await offlineStorage.getDownload(item!.Id);
        if (downloaded) {
          const blobUrl = URL.createObjectURL(downloaded.blob);
          blobUrlRef.current = blobUrl;
          if (isMounted) setVideoSrc(blobUrl);
        } else if (isOnline) {
          const streamUrl = jellyfinApi.getStreamUrl(item!.Id);
          if (isMounted) setVideoSrc(streamUrl);
        } else {
          alert('Media not downloaded and device is offline.');
          onClose();
        }
      } catch (e) {
        console.warn('Failed to load video source', e);
        if (isOnline) {
          setVideoSrc(jellyfinApi.getStreamUrl(item!.Id));
        }
      } finally {
        if (isMounted) setLoadingMedia(false);
      }
    }

    loadSource();

    if (isOnline) {
      jellyfinApi.reportPlaybackStart(item.Id, 0);
    }

    return () => {
      isMounted = false;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      if (item && isOnline) {
        const videoEl = videoRef.current;
        const ticks = videoEl ? Math.floor(videoEl.currentTime * 10000000) : 0;
        jellyfinApi.reportPlaybackStopped(item.Id, ticks);
      }
    };
  }, [item, isOnline]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().catch((err) => {
        console.warn('Video play aborted or interrupted:', err);
        setIsPlaying(false);
      });
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current || !item) return;
    const time = videoRef.current.currentTime;
    setCurrentTime(time);
    const ticks = Math.floor(time * 10000000);

    offlineStorage.saveProgressLocally(item.Id, ticks, Math.floor(videoRef.current.duration * 10000000));

    if (isOnline && Math.floor(time) % 10 === 0) {
      jellyfinApi.reportPlaybackProgress(item.Id, ticks, !isPlaying);
    }
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.play().catch((err) => {
      console.warn('Video play aborted on load:', err);
      setIsPlaying(false);
    });
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    const hours = Math.floor(mins / 60);
    const displayMins = mins % 60;
    if (hours > 0) {
      return `${hours}:${displayMins < 10 ? '0' : ''}${displayMins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
    }
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col justify-between select-none animate-fade-in">
      {/* Top Bar */}
      <div className="absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#aa5cc3] flex items-center justify-center font-bold text-white text-sm">
            KNS
          </div>
          <div>
            <h2 className="text-white font-bold text-base">{item.Name}</h2>
            <p className="text-xs text-slate-400">{isOnline ? 'Streaming Online' : 'Playing Offline Download'}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Video Element */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        {loadingMedia && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10 space-y-2">
            <div className="w-10 h-10 border-4 border-[#aa5cc3] border-t-transparent rounded-full animate-spin" />
            <span className="text-white text-sm font-medium">Preparing media stream...</span>
          </div>
        )}
        <video
          ref={videoRef}
          src={videoSrc}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onClick={togglePlay}
          className="w-full h-full object-contain cursor-pointer"
          playsInline
          controls={false}
          onError={(e) => console.warn('Video element error:', e)}
        />
      </div>

      {/* Custom Control Bar */}
      <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex flex-col gap-3 z-20">
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-300 font-mono w-12 text-right">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#aa5cc3]"
          />
          <span className="text-xs text-slate-400 font-mono w-12">{formatTime(duration)}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="p-2 rounded-xl bg-[#aa5cc3] hover:bg-[#9124a3] text-white transition-colors"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>

            <button
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime -= 10;
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              title="Rewind 10s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime += 10;
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              title="Forward 10s"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen();
                } else {
                  document.exitFullscreen();
                }
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              title="Fullscreen"
            >
              <Maximize className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
