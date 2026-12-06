import React, { useState, useEffect } from 'react';
import { Download, Check, X, Film, Music, HardDrive, RefreshCw } from 'lucide-react';
import { AccountScopedDownload, offlineStorage } from '../services/offlineStorage';

interface ChromeDownloadManagerProps {
  serverUrl: string;
  userId: string;
  onOpenDownloads: () => void;
}

export const ChromeDownloadManager: React.FC<ChromeDownloadManagerProps> = ({
  serverUrl,
  userId,
  onOpenDownloads
}) => {
  const [activeDownloads, setActiveDownloads] = useState<AccountScopedDownload[]>([]);
  const [showShelf, setShowShelf] = useState(false);

  useEffect(() => {
    const poll = async () => {
      try {
        const list = await offlineStorage.getAllDownloadsForUser(serverUrl, userId || 'guest');
        setActiveDownloads(list);
        if (list.length > 0) {
          setShowShelf(true);
        }
      } catch (e) {
        console.error(e);
      }
    };
    poll();
    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [serverUrl, userId]);

  if (!showShelf || activeDownloads.length === 0) return null;

  const latest = activeDownloads[activeDownloads.length - 1];

  return (
    <div className="fixed bottom-20 inset-x-3 z-50 flex flex-col gap-2 max-w-sm mx-auto animate-slide-up">
      <div className="bg-[#1f2029]/98 backdrop-blur-2xl border border-white/20 rounded-2xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex items-center justify-between gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30">
          <Download className="w-5 h-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-xs font-bold text-white">
            <span className="truncate">{latest.item.Name}</span>
            <span className="text-[10px] text-cyan-400">Complete</span>
          </div>
          <p className="text-[10px] text-slate-300">Saved in offline app storage • {(latest.size / (1024 * 1024)).toFixed(1)} MB</p>
          <div className="w-full h-1 bg-white/20 rounded-full mt-1 overflow-hidden">
            <div className="w-full h-full bg-cyan-400 rounded-full" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onOpenDownloads}
            className="px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black text-xs font-bold shadow transition-all"
          >
            Open
          </button>
          <button
            onClick={() => setShowShelf(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
