import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Film,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Shuffle,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { BROADCAST_STAGE_IMAGE } from '../data/characters';
import { playClayImpact, playKoHorn, playRingBell, playTauntChime } from '../lib/soundFx';
import {
  extendFinisherVideo,
  generateCommentary,
  getDownloadUrl,
  renderFinisherVideo,
} from '../lib/studioApi';
import { DIVISION_LABELS } from '../types/studio';
import type { Character, CommentaryLine, FighterMediaState, VaultItem } from '../types/studio';
import FighterAvatar from './FighterAvatar';

type ArenaState = 'SELECTING' | 'FIGHTING' | 'FINISH_READY';

interface MatchupArenaProps {
  characters: Character[];
  initialRedId?: string;
  initialBlueId?: string;
  mediaByFighter: Record<string, FighterMediaState>;
  onAddVaultItem: (item: VaultItem) => void;
}

const FEATURED_MATCHUPS: Array<{ label: string; redId: string; blueId: string }> = [
  { label: 'Jim Morrison vs. Tom Hanks', redId: 'jim-morrison', blueId: 'tom-hanks-dad' },
  { label: "Jonny Potseed vs. Rosie O'Donnell", redId: 'jonny-potseed', blueId: 'rosie-view-flipper' },
  { label: 'Granny vs. Oprah Winfrey', redId: 'granny', blueId: 'oprah-car-dropper' },
  { label: 'Eddie the Green Yeti vs. The Donald', redId: 'eddie-green-yeti', blueId: 'hairpiece-mogul' },
];

function hpStatusText(hp: number): string {
  if (hp <= 0) return 'KO';
  if (hp <= 25) return 'DIZZY';
  if (hp <= 55) return 'SCUFFED';
  return 'STABLE';
}

export default function MatchupArena({
  characters,
  initialRedId,
  initialBlueId,
  mediaByFighter,
  onAddVaultItem,
}: MatchupArenaProps) {
  const [redId, setRedId] = useState<string>(initialRedId || characters[0].id);
  const [blueId, setBlueId] = useState<string>(
    initialBlueId ||
      characters.find((c) => c.division === 'rivals')?.id ||
      characters[1]?.id ||
      characters[0].id
  );

  const [arenaState, setArenaState] = useState<ArenaState>('SELECTING');
  const [redHp, setRedHp] = useState(100);
  const [blueHp, setBlueHp] = useState(100);
  const [redHype, setRedHype] = useState(25);
  const [blueHype, setBlueHype] = useState(25);
  const [round, setRound] = useState(1);
  const [winnerCorner, setWinnerCorner] = useState<'red' | 'blue' | null>(null);
  const [shakeCorner, setShakeCorner] = useState<'red' | 'blue' | null>(null);
  const [boutLog, setBoutLog] = useState<string[]>([]);
  const [isAutoSimming, setIsAutoSimming] = useState(false);

  // Broadcast Finisher Production State
  const [videoDuration, setVideoDuration] = useState<'6s' | '10s'>('6s');
  const [matchVideoUrl, setMatchVideoUrl] = useState<string | null>(null);
  const [matchInteractionId, setMatchInteractionId] = useState<string | null>(null);
  const [commentaryAudioUrl, setCommentaryAudioUrl] = useState<string | null>(null);
  const [commentaryScript, setCommentaryScript] = useState<CommentaryLine[]>([]);
  const [busyTask, setBusyTask] = useState<null | 'video' | 'extend' | 'commentary'>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const autoSimTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialRedId && characters.some((c) => c.id === initialRedId)) {
      setRedId(initialRedId);
      if (initialRedId === blueId) {
        const alt = characters.find((c) => c.id !== initialRedId);
        if (alt) setBlueId(alt.id);
      }
    }
  }, [initialRedId, characters]);

  useEffect(() => {
    if (initialBlueId && characters.some((c) => c.id === initialBlueId) && initialBlueId !== initialRedId) {
      setBlueId(initialBlueId);
    }
  }, [initialBlueId, initialRedId, characters]);

  useEffect(() => {
    return () => {
      if (autoSimTimerRef.current) {
        window.clearInterval(autoSimTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!busyTask) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [busyTask]);

  const redFighter = useMemo(
    () => characters.find((c) => c.id === redId) || characters[0],
    [characters, redId]
  );
  const blueFighter = useMemo(
    () => characters.find((c) => c.id === blueId) || characters[1] || characters[0],
    [characters, blueId]
  );

  const winnerFighter = winnerCorner === 'blue' ? blueFighter : redFighter;
  const loserFighter = winnerCorner === 'blue' ? redFighter : blueFighter;

  const stopAutoSim = () => {
    if (autoSimTimerRef.current) {
      window.clearInterval(autoSimTimerRef.current);
      autoSimTimerRef.current = null;
    }
    setIsAutoSimming(false);
  };

  const resetBout = (nextState: ArenaState = 'SELECTING') => {
    stopAutoSim();
    setArenaState(nextState);
    setRedHp(100);
    setBlueHp(100);
    setRedHype(25);
    setBlueHype(25);
    setRound(1);
    setWinnerCorner(null);
    setShakeCorner(null);
    setBoutLog([]);
    setMatchVideoUrl(null);
    setMatchInteractionId(null);
    setCommentaryAudioUrl(null);
    setCommentaryScript([]);
    setErrorMessage(null);
  };

  const handleRandomMatchup = () => {
    if (characters.length < 2) return;
    const firstIdx = Math.floor(Math.random() * characters.length);
    let secondIdx = Math.floor(Math.random() * characters.length);
    while (secondIdx === firstIdx) {
      secondIdx = Math.floor(Math.random() * characters.length);
    }
    setRedId(characters[firstIdx].id);
    setBlueId(characters[secondIdx].id);
    resetBout('SELECTING');
  };

  const handleStartBout = () => {
    if (redFighter.id === blueFighter.id) {
      setErrorMessage('Select two different fighters for the Red and Blue corners.');
      return;
    }
    resetBout('FIGHTING');
    playRingBell();
    setBoutLog([
      `BELL RINGS! ${redFighter.name} squares off against ${blueFighter.name} inside the claymation ring.`,
    ]);
  };

  const triggerShake = (corner: 'red' | 'blue') => {
    setShakeCorner(corner);
    window.setTimeout(() => setShakeCorner(null), 240);
  };

  const executeExchange = (moveType: 'haymaker' | 'grapple' | 'taunt') => {
    if (arenaState !== 'FIGHTING') return;

    let nextRedHp = redHp;
    let nextBlueHp = blueHp;
    let nextRedHype = redHype;
    let nextBlueHype = blueHype;
    const newEntries: string[] = [];

    if (moveType === 'taunt') {
      playTauntChime();
      const hypeGain = 22 + Math.floor(redFighter.stats.grooviness / 10);
      nextRedHype = Math.min(100, nextRedHype + hypeGain);
      nextRedHp = Math.min(100, nextRedHp + 6);
      newEntries.push(
        `Round ${round}: ${redFighter.name} plays to the miniature clay crowd (+${hypeGain} Hype, +6 poise).`
      );
    } else {
      const isHeavy = moveType === 'grapple';
      playClayImpact(isHeavy);
      const baseDmg = isHeavy ? 18 : 13;
      const statBonus = Math.round((redFighter.stats.power - blueFighter.stats.durability * 0.45) / 8);
      const hypeMult = nextRedHype >= 80 ? 1.35 : 1;
      const dmg = Math.max(8, Math.round((baseDmg + statBonus + Math.floor(Math.random() * 7)) * hypeMult));
      nextBlueHp = Math.max(0, nextBlueHp - dmg);
      nextRedHype = Math.min(100, nextRedHype + (isHeavy ? 16 : 12));
      triggerShake('blue');
      newEntries.push(
        `Round ${round}: ${redFighter.name} lands a ${
          isHeavy ? 'thumb-crushing clay grapple' : 'wild plasticine haymaker'
        } on ${blueFighter.name} for ${dmg} DMG!`
      );
    }

    if (nextBlueHp <= 0) {
      playKoHorn();
      setRedHp(nextRedHp);
      setBlueHp(0);
      setRedHype(100);
      setWinnerCorner('red');
      setArenaState('FINISH_READY');
      stopAutoSim();
      setBoutLog((prev) => [
        ...newEntries,
        `KO! ${blueFighter.name} is wobbling on their wire armature — ${redFighter.name} is locked in for "${redFighter.finishingMove.name}"!`,
        ...prev,
      ]);
      return;
    }

    // Blue corner counter-turn
    const counterHeavy = Math.random() > 0.55;
    const blueBase = counterHeavy ? 16 : 11;
    const blueBonus = Math.round((blueFighter.stats.power - redFighter.stats.durability * 0.45) / 9);
    const blueDmg = Math.max(6, blueBase + blueBonus + Math.floor(Math.random() * 7));
    nextRedHp = Math.max(0, nextRedHp - blueDmg);
    nextBlueHype = Math.min(100, nextBlueHype + 14);
    triggerShake('red');

    newEntries.push(
      `${blueFighter.name} answers back with a ${
        counterHeavy ? 'chaotic studio prop slam' : 'sly elbow jab'
      } for ${blueDmg} DMG!`
    );

    setRedHp(nextRedHp);
    setBlueHp(nextBlueHp);
    setRedHype(nextRedHype);
    setBlueHype(nextBlueHype);
    setRound((r) => r + 1);

    if (nextRedHp <= 0) {
      playKoHorn();
      setWinnerCorner('blue');
      setArenaState('FINISH_READY');
      stopAutoSim();
      setBoutLog((prev) => [
        ...newEntries,
        `UPSET KO! ${redFighter.name} collapses into a crumpled clay heap — ${blueFighter.name} queues up "${blueFighter.finishingMove.name}"!`,
        ...prev,
      ]);
      return;
    }

    setBoutLog((prev) => [...newEntries.reverse(), ...prev].slice(0, 14));
  };

  const handleAutoSim = () => {
    if (arenaState === 'SELECTING') {
      handleStartBout();
    }
    setIsAutoSimming(true);
  };

  useEffect(() => {
    if (!isAutoSimming || arenaState !== 'FIGHTING') return;
    autoSimTimerRef.current = window.setInterval(() => {
      const moves: Array<'haymaker' | 'grapple' | 'taunt'> = ['haymaker', 'grapple', 'haymaker', 'taunt'];
      const pick = moves[Math.floor(Math.random() * moves.length)];
      executeExchange(pick);
    }, 650);
    return () => {
      if (autoSimTimerRef.current) {
        window.clearInterval(autoSimTimerRef.current);
        autoSimTimerRef.current = null;
      }
    };
  }, [isAutoSimming, arenaState, redHp, blueHp, redHype, round]);

  const handleGenerateCommentary = async (context: 'intro' | 'finisher') => {
    setBusyTask('commentary');
    setErrorMessage(null);
    try {
      const activeWinner = context === 'finisher' ? winnerFighter : redFighter;
      const activeOpponent = context === 'finisher' ? loserFighter : blueFighter;
      const res = await generateCommentary({
        winner: activeWinner,
        opponent: activeOpponent,
        context,
      });
      setCommentaryAudioUrl(res.audioUrl);
      setCommentaryScript(res.script);
      onAddVaultItem({
        id: res.mediaId,
        type: 'commentary',
        title:
          context === 'intro'
            ? `Pre-Fight Desk: ${redFighter.name} vs ${blueFighter.name}`
            : `Finisher Call: ${activeWinner.name} vs ${activeOpponent.name}`,
        subtitle: `Johnny Blaze & Nick Mold · ${activeWinner.finishingMove.name}`,
        url: res.audioUrl,
        fighterId: activeWinner.id,
        opponentId: activeOpponent.id,
        script: res.script,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate broadcast commentary.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleRenderMatchVideo = async () => {
    setBusyTask('video');
    setErrorMessage(null);
    try {
      const winnerImg = mediaByFighter[winnerFighter.id]?.modelSheetUrl || winnerFighter.defaultPortrait;
      const loserImg = mediaByFighter[loserFighter.id]?.modelSheetUrl || loserFighter.defaultPortrait;
      const res = await renderFinisherVideo({
        winner: winnerFighter,
        opponent: loserFighter,
        duration: videoDuration,
        winnerImageUrl: winnerImg,
        opponentImageUrl: loserImg,
      });
      setMatchVideoUrl(res.videoUrl);
      setMatchInteractionId(res.interactionId);
      onAddVaultItem({
        id: res.mediaId,
        type: 'video',
        title: `${winnerFighter.name} vs ${loserFighter.name}: ${winnerFighter.finishingMove.name}`,
        subtitle: `${res.duration} 720p Head-to-Head Claymation Finisher`,
        url: res.videoUrl,
        fighterId: winnerFighter.id,
        opponentId: loserFighter.id,
        interactionId: res.interactionId,
        duration: res.duration,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to render head-to-head finisher video.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleExtendMatchVideo = async () => {
    if (!matchInteractionId) return;
    setBusyTask('extend');
    setErrorMessage(null);
    try {
      const res = await extendFinisherVideo({
        interactionId: matchInteractionId,
        title: `${winnerFighter.name}-vs-${loserFighter.name}`,
      });
      setMatchVideoUrl(res.videoUrl);
      setMatchInteractionId(res.interactionId);
      onAddVaultItem({
        id: res.mediaId,
        type: 'video',
        title: `${winnerFighter.name} vs ${loserFighter.name} (Extended Replay)`,
        subtitle: 'Extended 6s Broadcast Aftermath',
        url: res.videoUrl,
        fighterId: winnerFighter.id,
        opponentId: loserFighter.id,
        interactionId: res.interactionId,
        duration: res.duration,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to extend matchup clip.');
    } finally {
      setBusyTask(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full px-6 sm:px-8 py-6 space-y-6">
      {/* Top Broadcast Controls & Featured Matchups */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#2C303A] pb-5">
        <div>
          <p className="text-xs font-medium text-neutral-400">
            Live Broadcast Soundstage · Head-to-Head Claymation Bout
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white mt-1 [text-wrap:balance]">
            Matchup Arena
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FEATURED_MATCHUPS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => {
                setRedId(preset.redId);
                setBlueId(preset.blueId);
                resetBout('SELECTING');
              }}
              className="px-3 py-1.5 text-xs font-medium bg-[#181A1F] hover:bg-[#21242B] text-neutral-300 hover:text-white border border-[#2C303A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
          <button
            onClick={handleRandomMatchup}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#21242B] hover:bg-[#2C303A] text-amber-400 border border-[#2C303A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle size={13} />
            Random Matchup
          </button>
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

      {/* Main Broadcast Ring Stage */}
      <div className="relative rounded-lg border border-[#2C303A] overflow-hidden bg-[#14161A]">
        <img
          src={BROADCAST_STAGE_IMAGE}
          alt="Claymation wrestling ring broadcast backdrop"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="relative bg-gradient-to-b from-[#101114]/70 via-[#101114]/80 to-[#101114]/95 p-6 sm:p-8 space-y-6">
          {/* Fighter Corners + VS Scoreboard */}
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-6 items-center">
            {/* Red Corner */}
            <div
              className={`lg:col-span-5 bg-[#181A1F]/95 border ${
                winnerCorner === 'red' ? 'border-amber-500' : 'border-[#2C303A]'
              } rounded-lg p-5 space-y-4 ${shakeCorner === 'red' ? 'animate-hit-shake' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-red-400">Red Corner</span>
                <select
                  aria-label="Select Red Corner fighter"
                  value={redFighter.id}
                  onChange={(e) => {
                    setRedId(e.target.value);
                    resetBout('SELECTING');
                  }}
                  className="bg-[#101114] border border-[#2C303A] rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({DIVISION_LABELS[c.division].split(' ')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-4">
                <FighterAvatar
                  fighter={redFighter}
                  imageUrl={mediaByFighter[redFighter.id]?.modelSheetUrl}
                  size="lg"
                  className="rounded-md border border-[#2C303A]"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-3xl font-extrabold text-white tracking-wide truncate">
                    {redFighter.name}
                  </h2>
                  <p className="text-xs text-neutral-400 truncate">{redFighter.subtitle}</p>
                  <p className="text-xs text-amber-400 mt-1 truncate">
                    Finisher: {redFighter.finishingMove.name}
                  </p>
                </div>
              </div>

              {/* Health & Hype HUD */}
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                    <span className="text-neutral-300">HP: {redHp}/100</span>
                    <span className={redHp <= 25 ? 'text-red-400 font-semibold' : 'text-green-400'}>
                      {hpStatusText(redHp)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#101114] rounded-sm overflow-hidden border border-[#2C303A]">
                    <div
                      className="h-full bg-red-600 transition-all duration-200"
                      style={{ width: `${redHp}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                    <span className="text-neutral-400">Hype Meter</span>
                    <span className="text-amber-400">{redHype}%</span>
                  </div>
                  <div className="h-1.5 bg-[#101114] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-200"
                      style={{ width: `${redHype}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Center VS & Round Callout */}
            <div className="lg:col-span-1 flex flex-col items-center justify-center text-center gap-2 py-2">
              <span className="font-display text-5xl font-extrabold text-white leading-none">VS</span>
              <span className="font-mono tabular-nums text-xs text-neutral-400">
                {arenaState === 'SELECTING'
                  ? 'PRE-BOUT'
                  : arenaState === 'FINISH_READY'
                    ? 'FINISH HIM'
                    : `ROUND ${round}`}
              </span>
            </div>

            {/* Blue Corner */}
            <div
              className={`lg:col-span-5 bg-[#181A1F]/95 border ${
                winnerCorner === 'blue' ? 'border-amber-500' : 'border-[#2C303A]'
              } rounded-lg p-5 space-y-4 ${shakeCorner === 'blue' ? 'animate-hit-shake' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-400">Blue Corner</span>
                <select
                  aria-label="Select Blue Corner fighter"
                  value={blueFighter.id}
                  onChange={(e) => {
                    setBlueId(e.target.value);
                    resetBout('SELECTING');
                  }}
                  className="bg-[#101114] border border-[#2C303A] rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({DIVISION_LABELS[c.division].split(' ')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-4">
                <FighterAvatar
                  fighter={blueFighter}
                  imageUrl={mediaByFighter[blueFighter.id]?.modelSheetUrl}
                  size="lg"
                  className="rounded-md border border-[#2C303A]"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-3xl font-extrabold text-white tracking-wide truncate">
                    {blueFighter.name}
                  </h2>
                  <p className="text-xs text-neutral-400 truncate">{blueFighter.subtitle}</p>
                  <p className="text-xs text-amber-400 mt-1 truncate">
                    Finisher: {blueFighter.finishingMove.name}
                  </p>
                </div>
              </div>

              {/* Health & Hype HUD */}
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                    <span className="text-neutral-300">HP: {blueHp}/100</span>
                    <span className={blueHp <= 25 ? 'text-red-400 font-semibold' : 'text-green-400'}>
                      {hpStatusText(blueHp)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#101114] rounded-sm overflow-hidden border border-[#2C303A]">
                    <div
                      className="h-full bg-amber-500 transition-all duration-200"
                      style={{ width: `${blueHp}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                    <span className="text-neutral-400">Hype Meter</span>
                    <span className="text-amber-400">{blueHype}%</span>
                  </div>
                  <div className="h-1.5 bg-[#101114] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-green-500 transition-all duration-200"
                      style={{ width: `${blueHype}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Ring Action Console */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#2C303A]">
            {arenaState === 'SELECTING' && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleStartBout}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Swords size={16} />
                  Start Match
                </button>
                <button
                  onClick={handleAutoSim}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#21242B] hover:bg-[#2B2F39] text-white text-sm font-medium rounded-md border border-[#2C303A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Zap size={15} className="text-amber-400" />
                  Auto-Sim to Finisher
                </button>
                <button
                  onClick={() => handleGenerateCommentary('intro')}
                  disabled={busyTask !== null}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#181A1F] hover:bg-[#21242B] text-neutral-200 text-sm font-medium rounded-md border border-[#2C303A] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic size={15} className="text-amber-400" />
                  Pre-Fight Desk Intro
                </button>
              </div>
            )}

            {arenaState === 'FIGHTING' && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => executeExchange('haymaker')}
                  disabled={isAutoSimming}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Clay Haymaker
                </button>
                <button
                  onClick={() => executeExchange('grapple')}
                  disabled={isAutoSimming}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#101114] text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Signature Grapple
                </button>
                <button
                  onClick={() => executeExchange('taunt')}
                  disabled={isAutoSimming}
                  className="px-4 py-2.5 bg-[#21242B] hover:bg-[#2B2F39] text-white text-sm font-medium rounded-md border border-[#2C303A] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Crowd Taunt
                </button>
                <button
                  onClick={() => (isAutoSimming ? stopAutoSim() : setIsAutoSimming(true))}
                  className="px-4 py-2.5 bg-[#181A1F] hover:bg-[#21242B] text-amber-400 text-sm font-medium rounded-md border border-[#2C303A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAutoSimming ? 'Pause Auto-Sim' : 'Auto-Sim Bout'}
                </button>
              </div>
            )}

            {arenaState === 'FINISH_READY' && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 text-amber-400 font-semibold text-sm mr-2">
                  <Trophy size={16} />
                  Winner: {winnerFighter.name} — "{winnerFighter.finishingMove.name}" Ready
                </div>
                <button
                  onClick={() => resetBout('SELECTING')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#21242B] hover:bg-[#2B2F39] text-white text-sm font-medium rounded-md border border-[#2C303A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw size={15} />
                  Play Again
                </button>
              </div>
            )}

            {arenaState !== 'SELECTING' && arenaState !== 'FINISH_READY' && (
              <button
                onClick={() => resetBout('SELECTING')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-neutral-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw size={14} />
                Reset Match
              </button>
            )}
          </div>

          {/* Ringside Play-by-Play Log */}
          {boutLog.length > 0 && (
            <div className="bg-[#101114]/90 border border-[#2C303A] rounded-md p-4 max-h-36 overflow-y-auto space-y-1.5 text-xs text-neutral-300 font-mono">
              {boutLog.map((entry, idx) => (
                <div key={idx} className={idx === 0 ? 'text-white font-semibold' : 'text-neutral-400'}>
                  {entry}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Head-to-Head Broadcast Production Deck: Video + Dual-Announcer Booth */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* VS Finisher Video Monitor (7 cols) */}
        <div className="xl:col-span-7 bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                Head-to-Head Finishing Move Broadcast
              </h3>
              <p className="text-xs text-neutral-400">
                {winnerFighter.name} executes "{winnerFighter.finishingMove.name}" against {loserFighter.name}.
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

          <div className="relative aspect-video bg-[#101114] border border-[#2C303A] rounded-md overflow-hidden flex items-center justify-center broadcast-scanlines">
            {matchVideoUrl ? (
              <video
                key={matchVideoUrl}
                src={matchVideoUrl}
                controls
                playsInline
                loop
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <div className="text-center p-6 max-w-md space-y-2">
                <Film size={32} className="text-neutral-600 mx-auto" />
                <p className="text-sm font-medium text-neutral-200">
                  {arenaState === 'FINISH_READY'
                    ? 'KO Achieved — Ready to Shoot the Finisher Clip'
                    : 'Finish a bout or render the head-to-head finisher directly'}
                </p>
                <p className="text-xs text-neutral-500">
                  Uses both fighters' claymation sculpts to shoot a real 720p stop-motion Finishing Move Friday clip.
                </p>
              </div>
            )}

            {(busyTask === 'video' || busyTask === 'extend') && (
              <div className="absolute inset-0 bg-[#101114]/85 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 text-center">
                <Loader2 size={30} className="animate-spin text-red-500 mb-3" />
                <p className="text-sm font-semibold">
                  {busyTask === 'extend'
                    ? 'Shooting extended victory aftermath...'
                    : `Rendering ${winnerFighter.name} vs ${loserFighter.name} finisher (${videoDuration})...`}
                </p>
                <span className="font-mono tabular-nums text-xs text-amber-400 mt-2">
                  {elapsedSeconds}s elapsed
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleRenderMatchVideo}
              disabled={busyTask !== null || redFighter.id === blueFighter.id}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play size={15} />
              Render VS Finisher Video
            </button>

            {matchInteractionId && (
              <button
                onClick={handleExtendMatchVideo}
                disabled={busyTask !== null}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2B2F39] text-white text-sm font-medium rounded-md border border-[#2C303A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film size={15} />
                Extend Clip (+6s)
              </button>
            )}

            {matchVideoUrl && (
              <a
                href={getDownloadUrl(matchVideoUrl)}
                download
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#21242B] hover:bg-[#2B2F39] text-neutral-200 text-sm font-medium rounded-md border border-[#2C303A] whitespace-nowrap shrink-0"
              >
                <Download size={15} />
                Download MP4
              </a>
            )}
          </div>
        </div>

        {/* Dual-Announcer Broadcast Booth (5 cols) */}
        <div className="xl:col-span-5 bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-white">Broadcast Commentary Booth</h3>
            <p className="text-xs text-neutral-400">
              Dual-speaker audio commentary by Johnny Blaze (Play-by-Play) and Nick Mold (Clay Physics).
            </p>
          </div>

          {commentaryAudioUrl ? (
            <div className="space-y-3">
              <audio
                key={commentaryAudioUrl}
                src={commentaryAudioUrl}
                controls
                className="w-full h-10"
              />
              <div className="bg-[#101114] border border-[#2C303A] rounded-md p-4 space-y-3 max-h-64 overflow-y-auto text-sm">
                {commentaryScript.map((item, idx) => (
                  <div key={idx} className="leading-relaxed">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span
                        className={`text-xs font-semibold ${
                          item.speaker === 'Johnny' ? 'text-amber-400' : 'text-green-400'
                        }`}
                      >
                        {item.speaker === 'Johnny' ? 'Johnny Blaze' : 'Nick Mold'}
                      </span>
                      <span className="text-[11px] text-neutral-500 truncate">{item.style}</span>
                    </div>
                    <p className="text-neutral-200 text-xs sm:text-sm">{item.line}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-[#101114] border border-[#2C303A] rounded-md p-6 text-center space-y-2">
              <Mic size={28} className="text-neutral-600 mx-auto" />
              <p className="text-sm font-medium text-neutral-300">Announcer mics standing by</p>
              <p className="text-xs text-neutral-500">
                Generate a live two-voice broadcast call with laughs, gasps, and ringside banter.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleGenerateCommentary('finisher')}
              disabled={busyTask !== null || redFighter.id === blueFighter.id}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#101114] text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {busyTask === 'commentary' ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Mic size={15} />
              )}
              {busyTask === 'commentary'
                ? `Recording Booth (${elapsedSeconds}s)...`
                : 'Generate Finisher Commentary'}
            </button>

            {commentaryAudioUrl && (
              <a
                href={getDownloadUrl(commentaryAudioUrl)}
                download
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-neutral-300 hover:text-white border border-[#2C303A] rounded-md whitespace-nowrap shrink-0"
              >
                <Download size={14} />
                Download WAV
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
