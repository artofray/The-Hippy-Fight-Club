import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Music,
  Play,
  Search,
  Swords,
  Wand2,
} from 'lucide-react';
import { BROADCAST_STAGE_IMAGE } from '../data/characters';
import {
  extendFinisherVideo,
  generateCommentary,
  generateEntranceMusic,
  generateModelSheet,
  getDownloadUrl,
  renderFinisherVideo,
  sculptEditModelSheet,
} from '../lib/studioApi';
import { DIVISION_LABELS } from '../types/studio';
import type { Character, FighterDivision, FighterMediaState, VaultItem } from '../types/studio';
import FighterAvatar from './FighterAvatar';

interface RosterStudioProps {
  characters: Character[];
  selectedId: string;
  onSelectFighter: (id: string) => void;
  mediaByFighter: Record<string, FighterMediaState>;
  onUpdateFighterMedia: (fighterId: string, patch: Partial<FighterMediaState>) => void;
  onAddVaultItem: (item: VaultItem) => void;
  onSendToArena: (fighterId: string) => void;
}

const DIVISION_TABS: Array<{ key: 'all' | FighterDivision; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'greenbacks', label: 'Greenbacks' },
  { key: 'legends', label: 'Legends' },
  { key: 'rivals', label: 'Rivals' },
  { key: 'minted', label: 'NFTs' },
];

export default function RosterStudio({
  characters,
  selectedId,
  onSelectFighter,
  mediaByFighter,
  onUpdateFighterMedia,
  onAddVaultItem,
  onSendToArena,
}: RosterStudioProps) {
  const [divisionFilter, setDivisionFilter] = useState<'all' | FighterDivision>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sheetResolution, setSheetResolution] = useState<'1K' | '2K'>('1K');
  const [sheetFormat, setSheetFormat] = useState<'turnaround' | 'portrait'>('turnaround');
  const [sculptPrompt, setSculptPrompt] = useState('');
  const [videoDuration, setVideoDuration] = useState<'6s' | '10s'>('6s');
  const [showLyrics, setShowLyrics] = useState(false);

  const [busyTask, setBusyTask] = useState<
    null | 'sheet' | 'edit' | 'video' | 'extend' | 'music' | 'commentary'
  >(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedFighter = useMemo(
    () => characters.find((c) => c.id === selectedId) || characters[0],
    [characters, selectedId]
  );

  const currentMedia = mediaByFighter[selectedFighter.id] || {};

  const filteredCharacters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return characters.filter((char) => {
      if (divisionFilter !== 'all' && char.division !== divisionFilter) return false;
      if (!q) return true;
      return (
        char.name.toLowerCase().includes(q) ||
        char.subtitle.toLowerCase().includes(q) ||
        char.finishingMove.name.toLowerCase().includes(q)
      );
    });
  }, [characters, divisionFilter, searchQuery]);

  // Live timer during long-running video/audio renders
  useEffect(() => {
    if (!busyTask) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [busyTask]);

  const handleGenerateSheet = async () => {
    setBusyTask('sheet');
    setErrorMessage(null);
    try {
      const res = await generateModelSheet(selectedFighter, sheetResolution, sheetFormat);
      onUpdateFighterMedia(selectedFighter.id, { modelSheetUrl: res.imageUrl });
      onAddVaultItem({
        id: res.mediaId,
        type: 'image',
        title: `${selectedFighter.name} — ${sheetFormat === 'turnaround' ? 'Turnaround Sheet' : 'Collector Portrait'}`,
        subtitle: `${res.resolution} Claymation Sculpt · ${DIVISION_LABELS[selectedFighter.division]}`,
        url: res.imageUrl,
        fighterId: selectedFighter.id,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate model sheet.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleSculptEdit = async () => {
    const sourceUrl = currentMedia.modelSheetUrl || selectedFighter.defaultPortrait;
    if (!sourceUrl || !sculptPrompt.trim()) return;
    setBusyTask('edit');
    setErrorMessage(null);
    try {
      const res = await sculptEditModelSheet(sourceUrl, sculptPrompt, selectedFighter.name);
      onUpdateFighterMedia(selectedFighter.id, { modelSheetUrl: res.imageUrl });
      onAddVaultItem({
        id: res.mediaId,
        type: 'image',
        title: `${selectedFighter.name} — Sculpt Revision`,
        subtitle: sculptPrompt.trim().slice(0, 72),
        url: res.imageUrl,
        fighterId: selectedFighter.id,
        createdAt: Date.now(),
      });
      setSculptPrompt('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to edit clay sculpt.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleRenderVideo = async () => {
    setBusyTask('video');
    setErrorMessage(null);
    try {
      const refImage = currentMedia.modelSheetUrl || selectedFighter.defaultPortrait;
      const res = await renderFinisherVideo({
        winner: selectedFighter,
        duration: videoDuration,
        winnerImageUrl: refImage,
      });
      onUpdateFighterMedia(selectedFighter.id, {
        finisherVideoUrl: res.videoUrl,
        finisherInteractionId: res.interactionId,
      });
      onAddVaultItem({
        id: res.mediaId,
        type: 'video',
        title: `${selectedFighter.name}: ${selectedFighter.finishingMove.name}`,
        subtitle: `${res.duration} 720p Claymation Finisher Clip`,
        url: res.videoUrl,
        fighterId: selectedFighter.id,
        interactionId: res.interactionId,
        duration: res.duration,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to render finishing move video.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleExtendVideo = async () => {
    if (!currentMedia.finisherInteractionId) return;
    setBusyTask('extend');
    setErrorMessage(null);
    try {
      const res = await extendFinisherVideo({
        interactionId: currentMedia.finisherInteractionId,
        title: `${selectedFighter.name}-${selectedFighter.finishingMove.name}`,
      });
      onUpdateFighterMedia(selectedFighter.id, {
        finisherVideoUrl: res.videoUrl,
        finisherInteractionId: res.interactionId,
      });
      onAddVaultItem({
        id: res.mediaId,
        type: 'video',
        title: `${selectedFighter.name}: ${selectedFighter.finishingMove.name} (Extended)`,
        subtitle: 'Extended 6s Victory Aftermath Clip',
        url: res.videoUrl,
        fighterId: selectedFighter.id,
        interactionId: res.interactionId,
        duration: res.duration,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to extend video clip.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleGenerateMusic = async () => {
    setBusyTask('music');
    setErrorMessage(null);
    try {
      const res = await generateEntranceMusic(selectedFighter);
      onUpdateFighterMedia(selectedFighter.id, {
        entranceMusicUrl: res.audioUrl,
        entranceLyrics: res.lyrics,
      });
      onAddVaultItem({
        id: res.mediaId,
        type: 'music',
        title: `${selectedFighter.name} — Arena Entrance Theme`,
        subtitle: '30s Custom Entrance Track',
        url: res.audioUrl,
        fighterId: selectedFighter.id,
        lyrics: res.lyrics,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate entrance music.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleGenerateIntroCommentary = async () => {
    setBusyTask('commentary');
    setErrorMessage(null);
    try {
      const res = await generateCommentary({
        winner: selectedFighter,
        context: 'finisher',
      });
      onUpdateFighterMedia(selectedFighter.id, {
        commentaryAudioUrl: res.audioUrl,
        commentaryScript: res.script,
      });
      onAddVaultItem({
        id: res.mediaId,
        type: 'commentary',
        title: `Ringside Call: ${selectedFighter.finishingMove.name}`,
        subtitle: `Johnny Blaze & Nick Mold · ${selectedFighter.name}`,
        url: res.audioUrl,
        fighterId: selectedFighter.id,
        script: res.script,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate announcer commentary.');
    } finally {
      setBusyTask(null);
    }
  };

  const displaySheetUrl = currentMedia.modelSheetUrl || selectedFighter.defaultPortrait;

  return (
    <div className="max-w-[1440px] mx-auto w-full flex flex-col lg:flex-row min-h-[calc(100vh-64px)]">
      {/* Left Division Roster Rail */}
      <aside className="w-full lg:w-[300px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#2C303A] bg-[#14161A] flex flex-col">
        <div className="p-4 border-b border-[#2C303A] space-y-3">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fighters or finishers..."
              className="w-full bg-[#101114] border border-[#2C303A] rounded-md pl-9 pr-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-500/70"
            />
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-[#101114] rounded-md border border-[#2C303A]">
            {DIVISION_TABS.map((tab) => {
              const active = divisionFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setDivisionFilter(tab.key)}
                  className={`flex-1 min-w-[52px] px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#21242B] text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto max-h-[300px] lg:max-h-[calc(100vh-196px)] divide-y divide-[#23262E]">
          {filteredCharacters.length === 0 ? (
            <div className="p-6 text-center text-sm text-neutral-500">
              No fighters match your filter.
            </div>
          ) : (
            filteredCharacters.map((char) => {
              const active = char.id === selectedFighter.id;
              const charMedia = mediaByFighter[char.id];
              const hasMedia = Boolean(
                charMedia?.modelSheetUrl || charMedia?.finisherVideoUrl || charMedia?.entranceMusicUrl
              );
              return (
                <button
                  key={char.id}
                  onClick={() => {
                    onSelectFighter(char.id);
                    setErrorMessage(null);
                  }}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-[#21242B] text-white'
                      : 'text-neutral-300 hover:bg-[#1B1E24]'
                  }`}
                >
                  <FighterAvatar
                    fighter={char}
                    imageUrl={charMedia?.modelSheetUrl}
                    size="sm"
                    className="rounded"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate text-white">{char.name}</div>
                    <div className="text-xs text-neutral-400 truncate">
                      {char.subtitle} · {DIVISION_LABELS[char.division].split(' ')[0]}
                    </div>
                  </div>
                  {hasMedia && (
                    <span className="text-[11px] font-mono text-amber-400 shrink-0">READY</span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Broadcast Production Desk */}
      <section className="flex-1 min-w-0 bg-[#101114]">
        {/* Stage Header Banner */}
        <div className="relative h-44 sm:h-52 w-full overflow-hidden border-b border-[#2C303A]">
          <img
            src={BROADCAST_STAGE_IMAGE}
            alt="Hippy Fight Club stop-motion claymation ring broadcast soundstage"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/65 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-end p-6 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-neutral-300 mb-1">
                  {DIVISION_LABELS[selectedFighter.division]} · {selectedFighter.inspiration}
                  {selectedFighter.serialNumber ? ` · Mint #${selectedFighter.serialNumber}` : ''}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white leading-none [text-wrap:balance]">
                  {selectedFighter.name}
                </h1>
                <p className="text-amber-400 font-medium text-sm sm:text-base mt-1">
                  {selectedFighter.subtitle}
                </p>
              </div>
              <button
                onClick={() => onSendToArena(selectedFighter.id)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Swords size={16} />
                Fight in Arena
              </button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mx-6 sm:mx-8 mt-6 px-4 py-3 bg-red-950/50 border border-red-700/60 rounded-md flex items-center justify-between gap-4 text-sm text-red-200">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs font-medium text-red-300 hover:text-white whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Two-Column Production Content */}
        <div className="p-6 sm:p-8 grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left Column (5 cols): Character Dossier & Specs */}
          <div className="xl:col-span-5 space-y-6">
            {/* Combat Attribute Strip */}
            <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Fighter Ratings</h2>
              <div className="grid grid-cols-2 gap-4">
                {(
                  [
                    ['Power', selectedFighter.stats.power, 'bg-red-500'],
                    ['Grooviness', selectedFighter.stats.grooviness, 'bg-green-500'],
                    ['Durability', selectedFighter.stats.durability, 'bg-amber-500'],
                    ['Chaos', selectedFighter.stats.chaos, 'bg-orange-500'],
                  ] as const
                ).map(([label, value, barColor]) => (
                  <div key={label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-neutral-400">{label}</span>
                      <span className="font-mono tabular-nums text-white font-semibold">{value}</span>
                    </div>
                    <div className="h-1.5 bg-[#101114] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all duration-300`}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Biography & Lore */}
            <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-white mb-2">Biography</h2>
                <p className="text-sm text-neutral-300 leading-relaxed">{selectedFighter.biography}</p>
              </div>

              <div className="pt-4 border-t border-[#2C303A]">
                <h2 className="text-sm font-semibold text-white mb-2">Clay Sculpting Aesthetic</h2>
                <p className="text-sm text-neutral-300 leading-relaxed">{selectedFighter.aesthetic}</p>
              </div>

              <div className="pt-4 border-t border-[#2C303A]">
                <h2 className="text-sm font-semibold text-white mb-3">Visual Details</h2>
                <ul className="space-y-2.5 text-sm text-neutral-300 leading-relaxed">
                  {selectedFighter.visualDetails.map((detail, idx) => {
                    const colonIdx = detail.indexOf(':');
                    if (colonIdx > 0) {
                      const label = detail.slice(0, colonIdx);
                      const body = detail.slice(colonIdx + 1);
                      return (
                        <li key={idx}>
                          <span className="font-semibold text-white">{label}:</span>
                          {body}
                        </li>
                      );
                    }
                    return <li key={idx}>{detail}</li>;
                  })}
                </ul>
              </div>
            </div>

            {/* Signature Finishing Move Blueprint */}
            <div className="bg-[#181A1F] border border-red-900/60 rounded-lg p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-red-400">Signature Finishing Move</span>
                <span className="text-xs font-mono text-neutral-400">CLAY FINISHER</span>
              </div>
              <h3 className="font-display text-3xl font-bold text-white tracking-wide">
                {selectedFighter.finishingMove.name}
              </h3>
              <p className="text-sm text-neutral-300 leading-relaxed">
                {selectedFighter.finishingMove.description}
              </p>
            </div>

            {/* Minted NFT Trait Rarity Table (if applicable) */}
            {selectedFighter.nftTraits && selectedFighter.nftTraits.length > 0 && (
              <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-white">S-NFT Trait Rarity</h2>
                  <span className="text-xs font-mono text-amber-400">
                    {selectedFighter.rarityTier || 'Rare'} · #{selectedFighter.serialNumber}
                  </span>
                </div>
                <div className="divide-y divide-[#2C303A] text-sm">
                  {selectedFighter.nftTraits.map((trait, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <span className="text-xs text-neutral-500 block">{trait.category}</span>
                        <span className="text-neutral-200 font-medium truncate block">{trait.value}</span>
                      </div>
                      <span className="font-mono tabular-nums text-xs text-amber-400 shrink-0">
                        {trait.rarityPercent.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column (7 cols): Claymation Media Production Suite */}
          <div className="xl:col-span-7 space-y-6">
            {/* 1. High-Res Model Sheet Studio */}
            <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">Claymation Model Sheet</h2>
                  <p className="text-xs text-neutral-400">
                    Generate a high-res stop-motion character turnaround or collector card sculpt.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center p-0.5 bg-[#101114] border border-[#2C303A] rounded-md text-xs">
                    {(['turnaround', 'portrait'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setSheetFormat(fmt)}
                        className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                          sheetFormat === fmt ? 'bg-[#21242B] text-white' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {fmt === 'turnaround' ? '16:9 Sheet' : '1:1 Card'}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center p-0.5 bg-[#101114] border border-[#2C303A] rounded-md text-xs font-mono">
                    {(['1K', '2K'] as const).map((res) => (
                      <button
                        key={res}
                        onClick={() => setSheetResolution(res)}
                        className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                          sheetResolution === res ? 'bg-[#21242B] text-amber-400' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {res}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative w-full aspect-video bg-[#101114] border border-[#2C303A] rounded-md overflow-hidden flex items-center justify-center">
                {displaySheetUrl ? (
                  <img
                    src={displaySheetUrl}
                    alt={`${selectedFighter.name} claymation model sheet`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain bg-[#101114]"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-6 max-w-sm">
                    <ImageIcon size={32} className="text-neutral-600 mb-3" />
                    <p className="text-sm font-medium text-neutral-300">No model sheet sculpted yet</p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Generate a multi-angle stop-motion turnaround sheet to guide finishing-move videos.
                    </p>
                  </div>
                )}

                {(busyTask === 'sheet' || busyTask === 'edit') && (
                  <div className="absolute inset-0 bg-[#101114]/80 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 text-center">
                    <Loader2 size={28} className="animate-spin text-amber-400 mb-3" />
                    <p className="text-sm font-semibold">
                      {busyTask === 'edit' ? 'Applying clay sculpt revision...' : `Sculpting ${sheetResolution} claymation sheet...`}
                    </p>
                    <span className="font-mono tabular-nums text-xs text-neutral-400 mt-1">
                      {elapsedSeconds}s elapsed
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleGenerateSheet}
                  disabled={busyTask !== null}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#101114] text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon size={16} />
                  Generate Model Sheet
                </button>

                {currentMedia.modelSheetUrl && (
                  <a
                    href={getDownloadUrl(currentMedia.modelSheetUrl)}
                    download
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2A2E37] text-neutral-200 text-sm font-medium rounded-md border border-[#2C303A] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download size={15} />
                    Download PNG
                  </a>
                )}
              </div>

              {/* Follow-up Sculpt Edit bar */}
              {displaySheetUrl && (
                <div className="pt-3 border-t border-[#2C303A] flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={sculptPrompt}
                    onChange={(e) => setSculptPrompt(e.target.value)}
                    placeholder="Sculpt edit prompt (e.g., Add oversized mirrored sunglasses and wrestling belt)"
                    className="flex-1 bg-[#101114] border border-[#2C303A] rounded-md px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-500/70"
                  />
                  <button
                    onClick={handleSculptEdit}
                    disabled={busyTask !== null || !sculptPrompt.trim()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#21242B] hover:bg-[#2B2F39] text-white text-sm font-medium rounded-md border border-[#2C303A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Wand2 size={15} />
                    Apply Sculpt Edit
                  </button>
                </div>
              )}
            </div>

            {/* 2. Real Claymation Finishing Move Video Generator */}
            <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">Finishing Move Video Clip</h2>
                  <p className="text-xs text-neutral-400">
                    Render a real 720p stop-motion claymation video of "{selectedFighter.finishingMove.name}".
                  </p>
                </div>
                <div className="flex items-center p-0.5 bg-[#101114] border border-[#2C303A] rounded-md text-xs font-mono">
                  {(['6s', '10s'] as const).map((dur) => (
                    <button
                      key={dur}
                      onClick={() => setVideoDuration(dur)}
                      className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                        videoDuration === dur ? 'bg-[#21242B] text-white' : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full aspect-video bg-[#101114] border border-[#2C303A] rounded-md overflow-hidden flex items-center justify-center broadcast-scanlines">
                {currentMedia.finisherVideoUrl ? (
                  <video
                    key={currentMedia.finisherVideoUrl}
                    src={currentMedia.finisherVideoUrl}
                    controls
                    playsInline
                    loop
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-6 max-w-sm">
                    <Film size={32} className="text-neutral-600 mb-3" />
                    <p className="text-sm font-medium text-neutral-300">Ready for Finishing Move Friday</p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Generates a real claymation video clip using the fighter's sculpt and signature move blueprint.
                    </p>
                  </div>
                )}

                {(busyTask === 'video' || busyTask === 'extend') && (
                  <div className="absolute inset-0 bg-[#101114]/85 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 text-center">
                    <Loader2 size={30} className="animate-spin text-red-500 mb-3" />
                    <p className="text-sm font-semibold">
                      {busyTask === 'extend'
                        ? 'Shooting extended victory aftermath...'
                        : `Shooting ${videoDuration} claymation finishing move clip...`}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">
                      Video rendering typically takes 30–90 seconds.
                    </p>
                    <span className="font-mono tabular-nums text-xs text-amber-400 mt-2">
                      {elapsedSeconds}s elapsed
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleRenderVideo}
                  disabled={busyTask !== null}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play size={15} />
                  Render Finisher Video
                </button>

                {currentMedia.finisherInteractionId && (
                  <button
                    onClick={handleExtendVideo}
                    disabled={busyTask !== null}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2A2E37] text-white text-sm font-medium rounded-md border border-[#2C303A] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Film size={15} />
                    Extend Clip (+6s)
                  </button>
                )}

                {currentMedia.finisherVideoUrl && (
                  <a
                    href={getDownloadUrl(currentMedia.finisherVideoUrl)}
                    download
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2A2E37] text-neutral-200 text-sm font-medium rounded-md border border-[#2C303A] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download size={15} />
                    Download MP4
                  </a>
                )}
              </div>
            </div>

            {/* 3. Audio Broadcast Suite: Entrance Music + Dual-Announcer Commentary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Entrance Music */}
              <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-white">Arena Entrance Track</h2>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {selectedFighter.musicStyle}
                  </p>
                </div>

                {currentMedia.entranceMusicUrl && (
                  <div className="space-y-2">
                    <audio
                      key={currentMedia.entranceMusicUrl}
                      src={currentMedia.entranceMusicUrl}
                      controls
                      className="w-full h-10"
                    />
                    {currentMedia.entranceLyrics && (
                      <div>
                        <button
                          onClick={() => setShowLyrics((v) => !v)}
                          className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                        >
                          {showLyrics ? 'Hide Track Lyrics' : 'Show Track Lyrics'}
                        </button>
                        {showLyrics && (
                          <pre className="mt-2 p-3 bg-[#101114] border border-[#2C303A] rounded text-xs text-neutral-300 whitespace-pre-wrap font-sans max-h-36 overflow-y-auto">
                            {currentMedia.entranceLyrics}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleGenerateMusic}
                    disabled={busyTask !== null}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2A2E37] text-white text-xs font-semibold rounded-md border border-[#2C303A] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {busyTask === 'music' ? (
                      <Loader2 size={14} className="animate-spin text-amber-400" />
                    ) : (
                      <Music size={14} className="text-amber-400" />
                    )}
                    {busyTask === 'music' ? `Composing (${elapsedSeconds}s)...` : 'Generate Entrance Track'}
                  </button>

                  {currentMedia.entranceMusicUrl && (
                    <a
                      href={getDownloadUrl(currentMedia.entranceMusicUrl)}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-neutral-300 hover:text-white border border-[#2C303A] rounded-md whitespace-nowrap shrink-0"
                    >
                      <Download size={13} />
                      MP3
                    </a>
                  )}
                </div>
              </div>

              {/* Dual-Announcer Commentary */}
              <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-white">Dual-Announcer Call</h2>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Johnny Blaze and Nick Mold call "{selectedFighter.finishingMove.name}" live from the broadcast booth.
                  </p>
                </div>

                {currentMedia.commentaryAudioUrl && (
                  <div className="space-y-2.5">
                    <audio
                      key={currentMedia.commentaryAudioUrl}
                      src={currentMedia.commentaryAudioUrl}
                      controls
                      className="w-full h-10"
                    />
                    {currentMedia.commentaryScript && currentMedia.commentaryScript.length > 0 && (
                      <div className="bg-[#101114] border border-[#2C303A] rounded p-3 max-h-36 overflow-y-auto space-y-2 text-xs">
                        {currentMedia.commentaryScript.map((entry, idx) => (
                          <div key={idx} className="leading-relaxed">
                            <span
                              className={`font-semibold ${
                                entry.speaker === 'Johnny' ? 'text-amber-400' : 'text-green-400'
                              }`}
                            >
                              {entry.speaker}:{' '}
                            </span>
                            <span className="text-neutral-300">{entry.line}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleGenerateIntroCommentary}
                    disabled={busyTask !== null}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2A2E37] text-white text-xs font-semibold rounded-md border border-[#2C303A] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {busyTask === 'commentary' ? (
                      <Loader2 size={14} className="animate-spin text-red-400" />
                    ) : (
                      <Mic size={14} className="text-red-400" />
                    )}
                    {busyTask === 'commentary'
                      ? `Recording Booth (${elapsedSeconds}s)...`
                      : 'Generate Commentary'}
                  </button>

                  {currentMedia.commentaryAudioUrl && (
                    <a
                      href={getDownloadUrl(currentMedia.commentaryAudioUrl)}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-neutral-300 hover:text-white border border-[#2C303A] rounded-md whitespace-nowrap shrink-0"
                    >
                      <Download size={13} />
                      WAV
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
