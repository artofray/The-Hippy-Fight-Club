// Fight mode: WarRoom-inspired holographic HUD over the Shady Acres arena.
// Responsive across portrait phones and wide landscape / Quest browsers.
import {
  CheckCircle2,
  Circle,
  Flame,
  Footprints,
  HelpCircle,
  Megaphone,
  Pause,
  RotateCcw,
  ScrollText,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import arenaImg from '../assets/game/arena.jpg';
import { loadGameSettings, saveGameSettings } from '../lib/gameSettings';
import type { GameSettings } from '../lib/gameSettings';
import {
  applyImmersiveFullscreen,
  isNativePlatform,
  registerAndroidBackButton,
  triggerHaptic,
} from '../lib/mobilePlatform';
import {
  playBlockClank,
  playClayImpact,
  playFinisherBeatFx,
  playFinisherStart,
  playKoHorn,
  playRingBell,
  playTauntChime,
  playUiTap,
  setAudioSettings,
} from '../lib/soundFx';
import { cpuMove, FINISH_HP, MAX_HP, MAX_METER, newFight, resolveTurn } from './engine';
import type { FightState, Move } from './engine';
import PauseSettingsModal from './PauseSettingsModal';
import { fighterById, ROSTER } from './roster';
import type { GameFighter } from './roster';
import Stage from './Stage';
import type { Action, Side, StageProps } from './Stage';

type Screen = 'select' | 'fight' | 'finisher' | 'ko';
type DockTab = 'actions' | 'finisher' | 'log' | 'guide';

interface LogEntry {
  turn: number;
  p1Move: Move;
  p2Move: Move;
  call: string;
  dmgToP1: number;
  dmgToP2: number;
}

const MOVE_INFO: Record<
  Move,
  { label: string; emoji: string; hint: string; dmg: string; keyHint: string; icon: ReactNode; accent: string }
> = {
  punch: {
    label: 'Punch',
    emoji: '👊',
    hint: 'Beats Kick',
    dmg: '8 DMG',
    keyHint: '1',
    icon: <Swords className="w-4 h-4 text-sky-300" />,
    accent: 'text-sky-300',
  },
  kick: {
    label: 'Kick',
    emoji: '🦶',
    hint: 'Beats Block',
    dmg: '14 DMG',
    keyHint: '2',
    icon: <Footprints className="w-4 h-4 text-amber-300" />,
    accent: 'text-amber-300',
  },
  block: {
    label: 'Block',
    emoji: '🛡️',
    hint: 'Counters Punch',
    dmg: '5 CTR',
    keyHint: '3',
    icon: <Shield className="w-4 h-4 text-emerald-300" />,
    accent: 'text-emerald-300',
  },
  taunt: {
    label: 'Taunt',
    emoji: '😜',
    hint: '+40 Hype · Risky',
    dmg: '+HYPE',
    keyHint: '4',
    icon: <Megaphone className="w-4 h-4 text-fuchsia-300" />,
    accent: 'text-fuchsia-300',
  },
};

const IMPACT_WORDS = ['THWACK!', 'SPLORT!', 'BONK!', 'SQUELCH!', 'KA-POW!', 'SPLAT!', 'WHUMP!'];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Bar({
  value,
  max,
  color,
  reverse,
  glow,
}: {
  value: number;
  max: number;
  color: string;
  reverse?: boolean;
  glow?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-full w-full bg-slate-950/85 rounded-full overflow-hidden border border-sky-300/20">
      <div
        className={`h-full transition-all duration-500 ${reverse ? 'ml-auto' : ''}`}
        style={{
          width: `${pct}%`,
          background: color,
          boxShadow: glow ? `0 0 10px ${glow}` : undefined,
        }}
      />
    </div>
  );
}

function TopCornerHud({
  fighter,
  hp,
  meter,
  side,
  label,
}: {
  fighter: GameFighter;
  hp: number;
  meter: number;
  side: Side;
  label: string;
}) {
  const right = side === 'right';
  const hpColor = right
    ? hp > 35
      ? 'linear-gradient(90deg, #ef4444, #f97316)'
      : '#dc2626'
    : hp > 55
      ? 'linear-gradient(90deg, #38bdf8, #34d399)'
      : hp > 25
        ? 'linear-gradient(90deg, #f59e0b, #fde047)'
        : '#ef4444';
  const meterReady = meter >= MAX_METER;

  return (
    <div className={`flex-1 min-w-0 flex items-center gap-2 sm:gap-2.5 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <div
        className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-xl overflow-hidden border-2 shrink-0 bg-slate-950 shadow-[0_0_14px_rgba(56,189,248,0.28)]"
        style={{ borderColor: fighter.color }}
      >
        <img src={fighter.face} alt={fighter.name} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <div className={`flex items-baseline justify-between gap-1.5 text-[11px] sm:text-xs font-bold leading-tight ${right ? 'flex-row-reverse' : ''}`}>
          <span className="truncate text-white">
            <span className={right ? 'text-rose-300/80' : 'text-sky-300/90'}>{label}</span>
            <span className="text-white/35 mx-1">·</span>
            {fighter.name}
          </span>
          <span className="font-mono text-[10px] sm:text-[11px] tabular-nums text-sky-100/85 shrink-0">
            {hp}/{MAX_HP}
          </span>
        </div>
        <div className="h-2.5 sm:h-3 mt-1">
          <Bar
            value={hp}
            max={MAX_HP}
            color={hpColor}
            reverse={right}
            glow={right ? 'rgba(239,68,68,0.45)' : 'rgba(56,189,248,0.45)'}
          />
        </div>
        <div className={`flex items-center gap-1.5 mt-1 ${right ? 'flex-row-reverse' : ''}`}>
          <div className="h-1.5 flex-1">
            <Bar
              value={meter}
              max={MAX_METER}
              color={meterReady ? 'linear-gradient(90deg, #facc15, #fef08a)' : 'linear-gradient(90deg, #a855f7, #38bdf8)'}
              reverse={right}
              glow={meterReady ? 'rgba(250,204,21,0.65)' : undefined}
            />
          </div>
          <span className={`font-mono text-[9px] tabular-nums shrink-0 ${meterReady ? 'text-amber-300 font-bold' : 'text-sky-200/60'}`}>
            {meter}%
          </span>
        </div>
      </div>
    </div>
  );
}

function SelectScreen({
  onFight,
  onOpenSettings,
  onExit,
}: {
  onFight: (p1: string, p2: string) => void;
  onOpenSettings: () => void;
  onExit?: () => void;
}) {
  const [p1, setP1] = useState(ROSTER[0].id);
  const [p2, setP2] = useState('orca-winfrey');
  // Picking the fighter the other side has swaps the two, so no button is ever dead.
  const pick1 = (id: string) => (id === p2 && setP2(p1), setP1(id));
  const pick2 = (id: string) => (id === p1 && setP1(p2), setP2(id));

  const a = fighterById(p1);
  const b = fighterById(p2);

  const renderGrid = (value: string, set: (id: string) => void, tag: string, ringColor: string) => (
    <div className="grid grid-cols-4 gap-2">
      {ROSTER.map((f) => {
        const active = value === f.id;
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => set(f.id)}
            aria-label={`${tag}: ${f.name}`}
            className={`group relative rounded-xl overflow-hidden border-2 transition cursor-pointer ${
              active
                ? 'scale-[1.03] shadow-[0_0_18px_rgba(56,189,248,0.45)] opacity-100'
                : 'border-sky-300/20 opacity-65 hover:opacity-95 hover:border-sky-300/50'
            }`}
            style={active ? { borderColor: ringColor } : undefined}
          >
            <img src={f.face} alt="" className="w-full aspect-square object-cover" />
            <div className="absolute top-1 left-1 px-1 rounded bg-slate-950/75 text-[8px] font-mono uppercase tracking-wider text-sky-200/80">
              {f.team === 'hippies' ? 'HIP' : 'VIL'}
            </div>
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent text-[10px] font-bold py-1 truncate px-1 text-white">
              {f.name.replace(/^The /, '').split(' ')[0]}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className="relative flex-1 flex flex-col overflow-hidden"
      style={{
        background: `linear-gradient(180deg, rgba(6,11,22,0.72) 0%, rgba(6,11,22,0.5) 45%, rgba(6,11,22,0.88) 100%), url(${arenaImg}) center / cover no-repeat`,
      }}
    >
      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-3 sm:px-6 pt-3 sm:pt-4 gap-2">
        <div className="holo-panel rounded-xl px-3 py-1.5 flex items-center gap-2 text-[11px] font-medium text-sky-100">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
          <span>Shady Acres Arena</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="holo-action-btn rounded-xl px-3 py-1.5 text-xs font-semibold text-sky-100 flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-300" />
            <span>Settings</span>
          </button>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="holo-action-btn rounded-xl px-3 py-1.5 text-xs font-semibold text-sky-100 cursor-pointer"
            >
              Studio
            </button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col gap-3 sm:gap-4 max-w-6xl w-full mx-auto">
        {/* Title Crest */}
        <div className="mx-auto text-center holo-panel rounded-2xl px-6 py-2.5 sm:px-10">
          <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-widest bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 bg-clip-text text-transparent">
            HIPPY FIGHT CLUB
          </div>
          <div className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.22em] text-sky-200/80">
            Tabletop Tactical Deathmatch · 1 vs CPU
          </div>
        </div>

        {/* Responsive 3-column desktop / stacked mobile picker */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr_1fr] gap-3 sm:gap-4 items-stretch flex-1 min-h-0">
          {/* P1 Picker */}
          <div className="holo-panel rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-sky-300 font-bold">Blue Corner · You</span>
              <span className="text-xs font-bold text-white truncate max-w-[55%]">{a.name}</span>
            </div>
            {renderGrid(p1, pick1, 'You', '#38bdf8')}
            <div className="mt-auto pt-2 border-t border-sky-300/15 text-[11px] text-sky-100/80">
              <span className="text-amber-300 font-semibold">Finisher: </span>
              {a.finisher.name}
            </div>
          </div>

          {/* Center Face-Off Preview */}
          <div className="holo-panel rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between gap-3">
            <div className="w-full flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-sky-200/70">
              <span>{a.tagline}</span>
              <span>{b.tagline}</span>
            </div>
            <div className="flex items-end justify-center gap-2 sm:gap-4 h-36 sm:h-48 md:h-56 w-full">
              <img
                src={a.body}
                alt={a.name}
                className="h-full max-w-[42%] object-contain drop-shadow-[0_10px_18px_rgba(56,189,248,0.35)]"
              />
              <div className="font-display text-3xl sm:text-4xl font-extrabold self-center text-amber-300 [text-shadow:0_0_16px_rgba(250,204,21,0.5)]">
                VS
              </div>
              <img
                src={b.body}
                alt={b.name}
                className="h-full max-w-[42%] object-contain -scale-x-100 drop-shadow-[0_10px_18px_rgba(244,63,94,0.35)]"
              />
            </div>
            <button
              type="button"
              onClick={() => onFight(p1, p2)}
              className="w-full py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-red-600 hover:brightness-110 active:translate-y-0.5 font-display text-3xl font-extrabold tracking-widest text-white shadow-[0_0_24px_rgba(239,68,68,0.45)] border border-amber-200/40 transition cursor-pointer"
            >
              FIGHT!
            </button>
          </div>

          {/* CPU Picker */}
          <div className="holo-panel rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-rose-300 font-bold">Red Corner · CPU</span>
              <span className="text-xs font-bold text-white truncate max-w-[55%]">{b.name}</span>
            </div>
            {renderGrid(p2, pick2, 'CPU', '#fb7185')}
            <div className="mt-auto pt-2 border-t border-sky-300/15 text-[11px] text-sky-100/80">
              <span className="text-rose-300 font-semibold">Finisher: </span>
              {b.finisher.name}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FightMode({ onExit }: { onExit?: () => void }) {
  const [screen, setScreen] = useState<Screen>('select');
  const [ids, setIds] = useState<[string, string]>([ROSTER[0].id, ROSTER[4]?.id ?? ROSTER[3].id]);
  const [fight, setFight] = useState<FightState>(newFight());
  const [busy, setBusy] = useState(false);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [call, setCall] = useState('');
  const [caption, setCaption] = useState('');
  const [tick, setTick] = useState(0);
  const [actions, setActions] = useState<Record<Side, Action>>({ left: 'idle', right: 'idle' });
  const [labels, setLabels] = useState<StageProps['labels']>({});
  const [damage, setDamage] = useState<StageProps['damage']>({});
  const [impactWord, setImpactWord] = useState<string | null>(null);
  const [finisher, setFinisher] = useState<StageProps['finisher']>(null);
  const [winner, setWinner] = useState<Side | null>(null);
  const [dockTab, setDockTab] = useState<DockTab>('actions');
  const [battleLog, setBattleLog] = useState<LogEntry[]>([]);
  const [landedHit, setLandedHit] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings(isNativePlatform()));

  const alive = useRef(true);
  const runIdRef = useRef(0);
  const pausedRef = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  pausedRef.current = menuOpen && screen !== 'select';

  useEffect(() => () => void (alive.current = false), []);

  // Persist settings and keep audio mixer in sync
  useEffect(() => {
    setAudioSettings(settings);
    saveGameSettings(settings);
  }, [settings]);

  // Apply immersive fullscreen automatically on native Android when enabled
  useEffect(() => {
    if (isNativePlatform()) {
      void applyImmersiveFullscreen(settings.fullscreenEnabled);
    }
  }, [settings.fullscreenEnabled]);

  // Keep fullscreen toggle accurate if user exits browser fullscreen via system Escape
  useEffect(() => {
    if (typeof document === 'undefined' || isNativePlatform()) return;
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setSettings((prev) => (prev.fullscreenEnabled === active ? prev : { ...prev, fullscreenEnabled: active }));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleFullscreen = useCallback((next: boolean) => {
    setSettings((prev) => ({ ...prev, fullscreenEnabled: next }));
    void applyImmersiveFullscreen(next);
  }, []);

  // Sleep that pauses cleanly while the pause menu is open and aborts if match resets
  const waitMs = useCallback(async (ms: number, runId: number): Promise<boolean> => {
    let remaining = ms;
    while (remaining > 0) {
      if (!alive.current || runIdRef.current !== runId) return false;
      if (pausedRef.current) {
        await sleep(80);
        continue;
      }
      const step = Math.min(80, remaining);
      await sleep(step);
      remaining -= step;
    }
    return alive.current && runIdRef.current === runId;
  }, []);

  const p1 = fighterById(ids[0]);
  const p2 = fighterById(ids[1]);

  const start = useCallback((a: string, b: string) => {
    runIdRef.current += 1;
    setMenuOpen(false);
    setIds([a, b]);
    setFight(newFight());
    setLastMove(null);
    setFinisher(null);
    setWinner(null);
    setActions({ left: 'idle', right: 'idle' });
    setLabels({});
    setDamage({});
    setImpactWord(null);
    setBattleLog([]);
    setLandedHit(false);
    setDockTab('actions');
    setCall(`${fighterById(a).name} vs ${fighterById(b).name}. Ding ding!`);
    setScreen('fight');
    setBusy(false);
    playRingBell();
    void triggerHaptic('tap', settingsRef.current.hapticsEnabled);
  }, []);

  const openFighterSelect = useCallback(() => {
    runIdRef.current += 1;
    setMenuOpen(false);
    setBusy(false);
    setFinisher(null);
    setLabels({});
    setImpactWord(null);
    setScreen('select');
    playUiTap();
  }, []);

  const runFinisher = async (attacker: Side) => {
    const runId = runIdRef.current;
    const att = attacker === 'left' ? p1 : p2;
    const vic = attacker === 'left' ? p2 : p1;
    const victim: Side = attacker === 'left' ? 'right' : 'left';
    setScreen('finisher');
    setBusy(true);
    setLabels({});
    setDamage({});
    setImpactWord(null);
    setCaption(`${att.name} goes for the finisher...`);
    setFinisher({ attacker, fx: [], beatKey: 0 });
    playFinisherStart();
    void triggerHaptic('finisherStart', settingsRef.current.hapticsEnabled);
    if (!(await waitMs(1300, runId))) return;
    let key = 1;
    for (const beat of att.finisher.beats) {
      if (!alive.current || runIdRef.current !== runId) return;
      const fill = (t: string) => t.replace(/\{A\}/g, att.name).replace(/\{V\}/g, vic.name);
      const fx = beat.fx ?? [];
      setCaption(fill(beat.caption));
      setFinisher({
        attacker,
        a: beat.a,
        v: beat.v,
        fx,
        bubble: beat.bubble ? { side: beat.bubble.who === 'A' ? attacker : victim, text: fill(beat.bubble.text) } : undefined,
        beatKey: key++,
      });
      if (fx.length > 0) {
        playFinisherBeatFx(fx);
      }
      if (fx.some((item) => item === 'impact' || item === 'shake' || item === 'screech' || item === 'mouth' || item === 'pill' || item === 'puddle' || item === 'ash')) {
        void triggerHaptic('finisherBeat', settingsRef.current.hapticsEnabled);
      }
      if (!(await waitMs(beat.ms, runId))) return;
    }
    playKoHorn();
    void triggerHaptic('ko', settingsRef.current.hapticsEnabled);
    setWinner(attacker);
    setScreen('ko');
    setBusy(false);
  };

  const play = async (m1: Move) => {
    if (busy || menuOpen || screen !== 'fight') return;
    const runId = runIdRef.current;
    setBusy(true);
    const m2 = cpuMove(fight, lastMove);
    const r = resolveTurn(fight, m1, m2, p1.name, p2.name);
    const act = (mine: Move, dealt: number, taken: number): Action =>
      dealt > 0 ? 'lunge' : taken > 0 ? 'hit' : mine === 'block' ? 'block' : mine === 'taunt' ? 'taunt' : 'lunge';
    setTick((t) => t + 1);
    setActions({ left: act(m1, r.dmgToP2, r.dmgToP1), right: act(m2, r.dmgToP1, r.dmgToP2) });
    setLabels({ left: MOVE_INFO[m1].label.toUpperCase(), right: MOVE_INFO[m2].label.toUpperCase() });
    setDamage({ left: r.dmgToP1, right: r.dmgToP2 });
    const hit = r.dmgToP1 + r.dmgToP2 > 0;
    const heavy = Math.max(r.dmgToP1, r.dmgToP2) >= 14;
    if (r.dmgToP2 > 0) setLandedHit(true);
    setImpactWord(hit ? IMPACT_WORDS[Math.floor(Math.random() * IMPACT_WORDS.length)] : null);
    if (hit) {
      playClayImpact(heavy);
      void triggerHaptic(heavy ? 'heavyHit' : 'hit', settingsRef.current.hapticsEnabled);
    } else if (m1 === 'block' || m2 === 'block') {
      playBlockClank();
      void triggerHaptic('block', settingsRef.current.hapticsEnabled);
    } else if (m1 === 'taunt' || m2 === 'taunt') {
      playTauntChime();
      void triggerHaptic('tap', settingsRef.current.hapticsEnabled);
    }
    setCall(r.call);
    setBattleLog((prev) => [
      { turn: fight.turn, p1Move: m1, p2Move: m2, call: r.call, dmgToP1: r.dmgToP1, dmgToP2: r.dmgToP2 },
      ...prev.slice(0, 7),
    ]);
    setFight(r.state);
    setLastMove(m1);
    if (!(await waitMs(900, runId))) return;
    setLabels({});
    setImpactWord(null);
    if (r.state.finisher === 'p2') {
      setCall(`${p2.name} smells blood...`);
      if (!(await waitMs(700, runId))) return;
      return runFinisher('right');
    }
    if (r.state.finisher === 'p1') {
      setCall(
        r.state.p2.hp <= 0
          ? `${p2.name} is seeing stars. FINISH 'EM!`
          : `Hype meter's full and ${p2.name} is wobbly. Unleash your finisher or keep swinging!`
      );
    }
    setBusy(false);
  };

  const canFinish = screen === 'fight' && fight.finisher === 'p1';
  const mustFinish = canFinish && fight.p2.hp <= 0;

  // Android hardware back button handling via Capacitor App plugin
  useEffect(() => {
    return registerAndroidBackButton(() => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (screen !== 'select') {
        setMenuOpen(true);
        return true;
      }
      return false;
    });
  }, [menuOpen, screen]);

  // Desktop / Quest keyboard shortcuts (Escape toggles Pause; 1-4 moves; F/Space Finisher)
  const playRef = useRef(play);
  playRef.current = play;
  const finishRef = useRef(runFinisher);
  finishRef.current = runFinisher;
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) {
          setMenuOpen(false);
        } else if (screen !== 'select') {
          setMenuOpen(true);
        }
        return;
      }
      if (screen !== 'fight' || busy || menuOpen) return;
      if (e.key === '1' && !mustFinish) playRef.current('punch');
      else if (e.key === '2' && !mustFinish) playRef.current('kick');
      else if (e.key === '3' && !mustFinish) playRef.current('block');
      else if (e.key === '4' && !mustFinish) playRef.current('taunt');
      else if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && canFinish) {
        e.preventDefault();
        finishRef.current('left');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, busy, menuOpen, canFinish, mustFinish]);

  const fighterStatusText = canFinish
    ? 'FINISHER READY'
    : fight.p1.hp <= 25
      ? 'CRITICAL'
      : fight.p1.meter >= MAX_METER
        ? 'HYPE MAXED'
        : busy
          ? 'IN MOTION'
          : 'READY';

  const fighterStatusColor = canFinish
    ? 'text-amber-300'
    : fight.p1.hp <= 25
      ? 'text-rose-400'
      : 'text-emerald-300';

  const objWeakened = fight.p2.hp <= FINISH_HP;
  const objFinished = screen === 'ko' && winner === 'left';

  const renderLeftPanelContent = () => {
    if (dockTab === 'finisher') {
      return (
        <div className="flex flex-col gap-1.5 h-full">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
            <span className="flex items-center gap-1.5 truncate">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              {p1.finisher.name}
            </span>
            <span className="font-mono text-[10px] text-sky-200/70 shrink-0">
              {p1.finisher.beats.length} beats
            </span>
          </div>
          <div className="space-y-1 text-[11px] text-sky-100/80 overflow-y-auto pr-1">
            {p1.finisher.beats.map((b, i) => (
              <div key={i} className="flex gap-1.5 leading-snug">
                <span className="font-mono text-sky-400 shrink-0">{i + 1}.</span>
                <span className="truncate">
                  {b.caption.replace(/\{A\}/g, p1.name).replace(/\{V\}/g, p2.name)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-1.5 border-t border-sky-300/15 text-[10px] font-mono text-sky-200/75">
            Unlock: Drop CPU to 0 HP, or 100% Hype vs ≤{FINISH_HP} HP
          </div>
        </div>
      );
    }

    if (dockTab === 'log') {
      return (
        <div className="flex flex-col gap-1.5 h-full">
          <div className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
            <ScrollText className="w-3.5 h-3.5" />
            Recent Exchanges
          </div>
          {battleLog.length === 0 ? (
            <div className="text-xs text-sky-100/50 my-auto">No moves traded yet. Pick an action to start Round 1!</div>
          ) : (
            <div className="space-y-1 overflow-y-auto pr-1 text-[11px]">
              {battleLog.slice(0, 4).map((entry) => (
                <div key={entry.turn} className="rounded-lg bg-slate-950/60 border border-sky-300/15 px-2 py-1">
                  <div className="flex items-center justify-between font-mono text-[10px] text-sky-300/80">
                    <span>R{entry.turn}</span>
                    <span>
                      {MOVE_INFO[entry.p1Move].emoji} vs {MOVE_INFO[entry.p2Move].emoji}
                    </span>
                  </div>
                  <div className="text-sky-50/90 leading-snug truncate">{entry.call}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Default / 'actions' / 'guide': Tactical Move Matchup Guide
    return (
      <div className="flex flex-col gap-1.5 h-full">
        <div className="text-[11px] font-bold text-sky-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            Tactical Triangle
          </span>
          <span className="font-mono text-[10px] text-sky-200/60">KEYS 1-4</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="rounded-lg bg-slate-950/55 border border-sky-300/15 px-2 py-1.5">
            <div className="font-bold text-sky-200">👊 Punch &gt; 🦶 Kick</div>
            <div className="text-[10px] text-sky-100/60">Fast jab · 8 dmg</div>
          </div>
          <div className="rounded-lg bg-slate-950/55 border border-sky-300/15 px-2 py-1.5">
            <div className="font-bold text-amber-200">🦶 Kick &gt; 🛡️ Block</div>
            <div className="text-[10px] text-sky-100/60">Guard break · 14 dmg</div>
          </div>
          <div className="rounded-lg bg-slate-950/55 border border-sky-300/15 px-2 py-1.5">
            <div className="font-bold text-emerald-200">🛡️ Block &gt; 👊 Punch</div>
            <div className="text-[10px] text-sky-100/60">Counter slap · 5 dmg</div>
          </div>
          <div className="rounded-lg bg-slate-950/55 border border-sky-300/15 px-2 py-1.5">
            <div className="font-bold text-fuchsia-200">😜 Taunt = +40 Hype</div>
            <div className="text-[10px] text-sky-100/60">1.5x dmg taken if hit</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#060b16] text-white select-none overflow-hidden"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {screen === 'select' ? (
        <SelectScreen onFight={start} onOpenSettings={() => setMenuOpen(true)} onExit={onExit} />
      ) : (
        <div className="relative flex-1 min-h-0 w-full h-full">
          {/* FULL-BLEED ARENA DIORAMA STAGE */}
          <div className="absolute inset-0">
            <Stage
              left={p1}
              right={p2}
              actions={actions}
              tick={tick}
              labels={labels}
              damage={damage}
              impactWord={impactWord}
              finisher={finisher}
            />
            {/* Subtle top/bottom edge vignette so floating glass HUD stays crisp */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(4,9,18,0.68) 0%, rgba(4,9,18,0.06) 24%, rgba(4,9,18,0.06) 66%, rgba(4,9,18,0.82) 100%)',
              }}
            />
          </div>

          {/* FINISHER / KO DRAMATIC BANNER */}
          {(screen === 'finisher' || screen === 'ko') && finisher && (
            <motion.div
              key="finisher-title"
              className="absolute top-[22%] inset-x-4 text-center pointer-events-none z-30"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={screen === 'ko' ? { scale: 1, opacity: 1 } : { scale: [0.3, 1.1, 1, 1], opacity: [0, 1, 1, 0] }}
              transition={screen === 'ko' ? { duration: 0.4 } : { duration: 1.5, times: [0, 0.2, 0.8, 1] }}
            >
              <div className="font-display font-extrabold text-[#FFE14D] text-3xl sm:text-5xl leading-tight [text-shadow:0_4px_0_#7a1d00,0_0_24px_rgba(0,0,0,0.9)]">
                {screen === 'ko' ? <span className="text-6xl sm:text-7xl">K.O.!</span> : (finisher.attacker === 'left' ? p1 : p2).finisher.name}
              </div>
            </motion.div>
          )}

          {/* FLOATING TOP HUD OVERLAY */}
          <div className="relative z-20 pointer-events-none px-2.5 sm:px-4 pt-2 sm:pt-3 flex items-start justify-between gap-2 sm:gap-3">
            {/* Top-Left Live Status Pill + Objectives (desktop/Quest wide) */}
            <div className="hidden lg:flex flex-col gap-2 w-52 pointer-events-auto">
              <div className="holo-panel rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white leading-none truncate">Shady Acres</div>
                    <div className="text-[9px] font-mono uppercase tracking-wider text-sky-300/80 mt-0.5">
                      Round {fight.turn} · Live Cage
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMenuOpen(true)}
                    title="Pause & Settings (Esc)"
                    aria-label="Pause match"
                    className="p-1.5 rounded-lg bg-slate-900/80 border border-sky-300/25 hover:border-sky-300/70 text-amber-300 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={openFighterSelect}
                    title="Change fighters"
                    aria-label="Change fighters"
                    className="p-1.5 rounded-lg bg-slate-900/80 border border-sky-300/25 hover:border-sky-300/70 text-sky-200 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="holo-panel rounded-xl p-2.5 text-[11px]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <Trophy className="w-3 h-3" />
                  Objectives
                </div>
                <div className="space-y-1 text-sky-100/85">
                  <div className="flex items-center gap-1.5">
                    {landedHit ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-sky-300/40 shrink-0" />
                    )}
                    <span className={landedHit ? 'line-through text-sky-100/55' : ''}>Land your first hit</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {objWeakened || fight.p1.meter >= MAX_METER ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-sky-300/40 shrink-0" />
                    )}
                    <span className={objWeakened || fight.p1.meter >= MAX_METER ? 'line-through text-sky-100/55' : ''}>
                      Weaken foe (≤{FINISH_HP} HP) or Max Hype
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {objFinished ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-amber-300/50 shrink-0" />
                    )}
                    <span className="truncate">Finish {p2.name}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Top-Center WarRoom Title Crest + Dual VS Bar */}
            <div className="flex-1 max-w-2xl mx-auto flex flex-col items-center gap-1.5 pointer-events-auto">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label="Pause match"
                  className="lg:hidden holo-panel rounded-lg px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  <Pause className="w-3 h-3" />
                  Pause
                </button>
                <div className="holo-panel rounded-full px-4 sm:px-6 py-0.5 sm:py-1 flex items-center gap-2">
                  <span className="font-display text-sm sm:text-lg font-extrabold tracking-[0.18em] text-amber-300">
                    HIPPY FIGHT CLUB
                  </span>
                  <span className="text-[10px] font-mono text-sky-200/75 border-l border-sky-300/25 pl-2">
                    R{fight.turn}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openFighterSelect}
                  className="lg:hidden holo-panel rounded-lg px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-sky-200 cursor-pointer"
                >
                  Roster
                </button>
              </div>

              <div className="w-full holo-panel rounded-2xl px-2.5 sm:px-4 py-2 flex items-center gap-2 sm:gap-3">
                <TopCornerHud fighter={p1} hp={fight.p1.hp} meter={fight.p1.meter} side="left" label="YOU" />
                <div className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/90 border border-amber-400/50 flex items-center justify-center font-display text-sm sm:text-base font-extrabold text-amber-300 shadow-[0_0_12px_rgba(250,204,21,0.3)]">
                  VS
                </div>
                <TopCornerHud fighter={p2} hp={fight.p2.hp} meter={fight.p2.meter} side="right" label="CPU" />
              </div>
            </div>

            {/* Top-Right Compact Telemetry Pill (desktop/Quest wide) */}
            <div className="hidden lg:flex flex-col items-end gap-2 w-52 pointer-events-auto">
              <div className="holo-panel rounded-xl px-3 py-2 flex items-center gap-3 text-[11px]">
                <div className="text-right">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-sky-300/75">Hype</div>
                  <div className="font-mono font-bold text-amber-300 tabular-nums">{fight.p1.meter}%</div>
                </div>
                <div className="h-6 w-px bg-sky-300/20" />
                <div className="text-right">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-sky-300/75">Finish Gate</div>
                  <div className="font-mono font-bold text-white tabular-nums">≤{FINISH_HP} HP</div>
                </div>
                {onExit && (
                  <>
                    <div className="h-6 w-px bg-sky-300/20" />
                    <button
                      type="button"
                      onClick={onExit}
                      className="text-[10px] font-mono uppercase tracking-wider text-sky-200 hover:text-white cursor-pointer"
                    >
                      Studio
                    </button>
                  </>
                )}
              </div>
              {canFinish && (
                <div className="holo-panel-gold rounded-xl px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-200 flex items-center gap-1.5 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Finisher Unlocked!
                </div>
              )}
            </div>
          </div>

          {/* FLOATING BOTTOM COMMAND DOCK */}
          <div className="absolute inset-x-0 bottom-0 z-20 px-2.5 sm:px-4 pb-2.5 sm:pb-3.5 flex flex-col items-center gap-1.5 sm:gap-2 pointer-events-none">
            {/* Announcer Live Call Pill */}
            <div className="holo-panel rounded-full px-4 py-1.5 max-w-2xl text-center text-xs sm:text-sm font-medium text-sky-50 shadow-lg">
              {screen === 'fight' ? call : caption}
            </div>

            {screen === 'fight' && (
              <div className="w-full max-w-6xl flex flex-col gap-1.5 pointer-events-auto">
                {/* Floating Category Tab Strip (WarRoom style) */}
                <div className="mx-auto holo-panel rounded-xl p-1 flex items-center gap-1">
                  {(
                    [
                      { id: 'actions', label: 'Combat', icon: <Swords className="w-3.5 h-3.5" /> },
                      { id: 'finisher', label: 'Finisher', icon: <Flame className="w-3.5 h-3.5" /> },
                      { id: 'log', label: 'Log', icon: <ScrollText className="w-3.5 h-3.5" /> },
                      { id: 'guide', label: 'Guide', icon: <HelpCircle className="w-3.5 h-3.5" /> },
                    ] as Array<{ id: DockTab; label: string; icon: ReactNode }>
                  ).map((t) => {
                    const active = dockTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDockTab(t.id)}
                        className={`px-2.5 sm:px-3.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                          active
                            ? 'bg-sky-400/25 text-white border border-sky-300/60 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                            : 'text-sky-200/70 hover:text-white border border-transparent'
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Mobile secondary drawer when viewing non-action tabs on small screens */}
                {dockTab !== 'actions' && (
                  <div className="md:hidden holo-panel rounded-2xl p-3 max-h-40 overflow-y-auto">
                    {renderLeftPanelContent()}
                  </div>
                )}

                {/* 3-Panel WarRoom Dock (desktop/Quest) + Streamlined Actions Dock (mobile) */}
                <div className="grid grid-cols-1 md:grid-cols-[1.05fr_1.15fr_1.35fr] gap-2 sm:gap-2.5 items-stretch">
                  {/* LEFT PANEL (md+): Tactical Menu / Finisher Script / Match Log */}
                  <div className="hidden md:flex holo-panel rounded-2xl p-3 flex-col min-h-[138px]">
                    {renderLeftPanelContent()}
                  </div>

                  {/* CENTER PANEL (md+): Selected Fighter Stat Card */}
                  <div className="hidden md:flex holo-panel rounded-2xl p-3 items-center gap-3 min-h-[138px]">
                    <div
                      className="w-20 h-24 rounded-xl overflow-hidden border-2 shrink-0 bg-slate-950/80 flex items-end justify-center p-1"
                      style={{ borderColor: p1.color }}
                    >
                      <img src={p1.body} alt={p1.name} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate font-bold text-sm text-white">{p1.name}</div>
                        <span className={`font-mono text-[10px] font-bold uppercase ${fighterStatusColor}`}>
                          {fighterStatusText}
                        </span>
                      </div>
                      <div className="text-[10px] text-sky-200/70 truncate">{p1.tagline}</div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono pt-1 border-t border-sky-300/15">
                        <div className="flex justify-between">
                          <span className="text-sky-300/70">HP</span>
                          <span className="text-white font-bold tabular-nums">{fight.p1.hp}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sky-300/70">HYPE</span>
                          <span className="text-amber-300 font-bold tabular-nums">{fight.p1.meter}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sky-300/70">JAB</span>
                          <span className="text-sky-100">8</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sky-300/70">KICK</span>
                          <span className="text-sky-100">14</span>
                        </div>
                      </div>
                      <div className="h-1.5 mt-0.5">
                        <Bar
                          value={fight.p1.meter}
                          max={MAX_METER}
                          color={canFinish ? '#facc15' : 'linear-gradient(90deg, #38bdf8, #a855f7)'}
                        />
                      </div>
                    </div>
                  </div>

                  {/* RIGHT PANEL (all viewports): Tactical Actions Grid + Finisher Trigger */}
                  <div className={`${canFinish ? 'holo-panel-gold' : 'holo-panel'} rounded-2xl p-2.5 sm:p-3 flex flex-col gap-2`}>
                    <div className="flex items-center justify-between px-0.5 text-[10px] font-mono uppercase tracking-wider">
                      <span className="text-sky-300 font-bold flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        Actions
                      </span>
                      <span className={canFinish ? 'text-amber-300 font-bold' : 'text-sky-200/60'}>
                        {mustFinish
                          ? 'OPPONENT STUNNED · FINISH NOW'
                          : canFinish
                            ? 'FINISHER READY (F)'
                            : `HYPE ${fight.p1.meter}%`}
                      </span>
                    </div>

                    {canFinish && (
                      <motion.button
                        type="button"
                        onClick={() => runFinisher('left')}
                        disabled={busy}
                        className="w-full py-2.5 sm:py-3 px-3 rounded-xl font-display text-2xl sm:text-3xl font-extrabold tracking-widest text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 shadow-[0_0_24px_rgba(250,204,21,0.55)] border border-yellow-100 cursor-pointer disabled:opacity-50"
                        animate={{ scale: [1, 1.025, 1] }}
                        transition={{ duration: 0.85, repeat: Infinity }}
                      >
                        FINISH! <span className="text-sm sm:text-base font-sans font-extrabold align-middle">({p1.finisher.name})</span>
                      </motion.button>
                    )}

                    {!mustFinish && (
                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                        {(Object.keys(MOVE_INFO) as Move[]).map((m) => {
                          const info = MOVE_INFO[m];
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => play(m)}
                              disabled={busy}
                              className="holo-action-btn rounded-xl px-2.5 py-2 sm:py-2.5 disabled:opacity-40 flex items-center gap-2 text-left cursor-pointer min-h-[50px]"
                            >
                              <span className="text-2xl leading-none shrink-0">{info.emoji}</span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-1">
                                  <span className="font-display text-xl sm:text-2xl font-extrabold leading-none tracking-wide text-white">
                                    {info.label}
                                  </span>
                                  <span className={`font-mono text-[9px] font-bold ${info.accent} hidden sm:inline`}>
                                    {info.dmg}
                                  </span>
                                </span>
                                <span className="block text-[10px] text-sky-100/65 truncate mt-0.5">{info.hint}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* KO POST-MATCH HOLOGRAPHIC CARD */}
            {screen === 'ko' && winner && (
              <div className="holo-panel-gold rounded-2xl p-3.5 sm:p-4 w-full max-w-md flex flex-col gap-3 pointer-events-auto">
                <div className="text-center">
                  <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-wider text-amber-300">
                    {winner === 'left' ? 'YOU WIN!' : 'YOU GOT FINISHED!'}
                  </div>
                  <div className="text-xs text-sky-100/75 mt-0.5">
                    {(winner === 'left' ? p1 : p2).name} wins with {(winner === 'left' ? p1 : p2).finisher.name}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => start(ids[0], ids[1])}
                    className="py-3 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 hover:brightness-110 font-display text-xl font-extrabold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Rematch
                  </button>
                  <button
                    type="button"
                    onClick={openFighterSelect}
                    className="holo-action-btn py-3 rounded-xl font-display text-xl font-extrabold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    New Fighters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <PauseSettingsModal
        open={menuOpen}
        inMatch={screen !== 'select'}
        settings={settings}
        onUpdateSettings={updateSettings}
        onToggleFullscreen={handleToggleFullscreen}
        onClose={() => setMenuOpen(false)}
        onRematch={() => start(ids[0], ids[1])}
        onSelectFighters={openFighterSelect}
      />
    </div>
  );
}
