import { useMemo, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Music,
  Swords,
  Trash2,
} from 'lucide-react';
import { extendFinisherVideo, getDownloadUrl } from '../lib/studioApi';
import type { VaultItem } from '../types/studio';

interface ClipVaultProps {
  items: VaultItem[];
  onAddVaultItem: (item: VaultItem) => void;
  onRemoveVaultItem: (id: string) => void;
  onNavigateStudio: () => void;
  onNavigateArena: () => void;
}

const FILTER_TABS: Array<{ key: 'all' | VaultItem['type']; label: string }> = [
  { key: 'all', label: 'All Reels' },
  { key: 'video', label: 'Finisher Videos' },
  { key: 'image', label: 'Model Sheets' },
  { key: 'commentary', label: 'Commentary' },
  { key: 'music', label: 'Entrance Music' },
];

export default function ClipVault({
  items,
  onAddVaultItem,
  onRemoveVaultItem,
  onNavigateStudio,
  onNavigateArena,
}: ClipVaultProps) {
  const [filter, setFilter] = useState<'all' | VaultItem['type']>('all');
  const [extendingId, setExtendingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.type === filter);
  }, [items, filter]);

  const handleExtend = async (item: VaultItem) => {
    if (!item.interactionId) return;
    setExtendingId(item.id);
    setErrorMessage(null);
    try {
      const res = await extendFinisherVideo({
        interactionId: item.interactionId,
        title: item.title,
      });
      onAddVaultItem({
        id: res.mediaId,
        type: 'video',
        title: `${item.title} (Extended)`,
        subtitle: 'Extended 6s Finishing Move Friday Cut',
        url: res.videoUrl,
        fighterId: item.fighterId,
        opponentId: item.opponentId,
        interactionId: res.interactionId,
        duration: res.duration,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to extend clip.');
    } finally {
      setExtendingId(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full px-6 sm:px-8 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#2C303A] pb-5">
        <div>
          <p className="text-xs font-medium text-neutral-400">
            Finishing Move Fridays Archive · Download & Extend Broadcast Reels
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white mt-1 [text-wrap:balance]">
            Clip Vault
          </h1>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#181A1F] border border-[#2C303A] rounded-md">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.key
                  ? 'bg-[#21242B] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {errorMessage && (
        <div className="px-4 py-3 bg-red-950/50 border border-red-700/60 rounded-md flex items-center justify-between gap-4 text-sm text-red-200">
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-xs font-medium text-red-300 hover:text-white whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-12 text-center space-y-4">
          <Film size={36} className="text-neutral-600 mx-auto" />
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-bold text-white tracking-wide">
              Vault Is Empty
            </h2>
            <p className="text-sm text-neutral-400 max-w-md mx-auto">
              Every claymation model sheet, finishing-move video clip, dual-announcer commentary track, and entrance song you produce is automatically archived here for replay and download.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onNavigateStudio}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#101114] text-sm font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Roster Studio
            </button>
            <button
              onClick={onNavigateArena}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Swords size={15} />
              Launch Matchup Arena
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-[#181A1F] border border-[#2C303A] rounded-lg overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Media Preview */}
                {item.type === 'video' && (
                  <div className="aspect-video bg-black border-b border-[#2C303A]">
                    <video
                      src={item.url}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}

                {item.type === 'image' && (
                  <div className="aspect-video bg-[#101114] border-b border-[#2C303A] overflow-hidden">
                    <img
                      src={item.url}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}

                {(item.type === 'commentary' || item.type === 'music') && (
                  <div className="p-4 bg-[#101114] border-b border-[#2C303A] space-y-3">
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                      {item.type === 'commentary' ? (
                        <Mic size={14} className="text-red-400" />
                      ) : (
                        <Music size={14} className="text-amber-400" />
                      )}
                      <span>{item.type === 'commentary' ? 'Dual-Announcer WAV' : 'Entrance Track MP3'}</span>
                    </div>
                    <audio src={item.url} controls className="w-full h-10" />
                  </div>
                )}

                {/* Metadata */}
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 font-mono">
                    <span>
                      {item.type === 'video'
                        ? `VIDEO · ${item.duration || '6s'}`
                        : item.type === 'image'
                          ? 'MODEL SHEET'
                          : item.type === 'commentary'
                            ? 'COMMENTARY'
                            : 'ENTRANCE TRACK'}
                    </span>
                    <span className="tabular-nums">
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white leading-snug">{item.title}</h3>
                  <p className="text-xs text-neutral-400">{item.subtitle}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="px-4 py-3 border-t border-[#2C303A] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <a
                    href={getDownloadUrl(item.url)}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#21242B] hover:bg-[#2B2F39] text-neutral-200 text-xs font-medium rounded border border-[#2C303A] whitespace-nowrap shrink-0"
                  >
                    <Download size={13} />
                    Download
                  </a>

                  {item.type === 'video' && item.interactionId && (
                    <button
                      onClick={() => handleExtend(item)}
                      disabled={extendingId !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-200 text-xs font-medium rounded border border-red-800/60 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {extendingId === item.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <ImageIcon size={13} className="hidden" />
                      )}
                      {extendingId === item.id ? 'Extending...' : 'Extend (+6s)'}
                    </button>
                  )}
                </div>

                <button
                  onClick={() => onRemoveVaultItem(item.id)}
                  aria-label={`Remove ${item.title} from vault`}
                  className="p-1.5 text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
