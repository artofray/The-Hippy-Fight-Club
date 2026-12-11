// WarRoom-styled Pause & Settings modal: Resume, Rematch, Fighter Select, independent volume controls, haptics, and fullscreen.
import {
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Users,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameSettings } from '../lib/gameSettings';
import { playClayImpact, playFinisherStart, playTauntChime, playUiTap } from '../lib/soundFx';
import { triggerHaptic } from '../lib/mobilePlatform';

export interface PauseSettingsModalProps {
  open: boolean;
  inMatch: boolean;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onToggleFullscreen: (next: boolean) => void;
  onClose: () => void;
  onRematch?: () => void;
  onSelectFighters?: () => void;
}

function VolumeSlider({
  label,
  hint,
  value,
  disabled,
  onChange,
  onPreview,
}: {
  label: string;
  hint: string;
  value: number;
  disabled: boolean;
  onChange: (v: number) => void;
  onPreview: () => void;
}) {
  const pct = Math.round(value * 100);
  return (
    <div className={`space-y-1 ${disabled ? 'opacity-45' : ''}`}>
      <div className="flex items-center justify-between text-xs">
        <div>
          <span className="font-semibold text-white">{label}</span>
          <span className="text-[10px] text-sky-200/60 ml-1.5">{hint}</span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-sky-200">{pct}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={onPreview}
        onKeyUp={onPreview}
        className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-900/90 accent-sky-400"
      />
    </div>
  );
}

export default function PauseSettingsModal({
  open,
  inMatch,
  settings,
  onUpdateSettings,
  onToggleFullscreen,
  onClose,
  onRematch,
  onSelectFighters,
}: PauseSettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={inMatch ? 'Pause Menu' : 'Game Settings'}
    >
      <div className="holo-panel rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sky-300/20 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-300" />
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-widest text-amber-300 leading-none">
              {inMatch ? 'MATCH PAUSED' : 'ARENA SETTINGS'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-1.5 rounded-lg bg-slate-900/80 border border-sky-300/25 hover:border-sky-300/70 text-sky-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Match Actions (Resume, Rematch, Fighter Selection) */}
        {inMatch && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 hover:brightness-110 text-slate-950 font-display text-xl font-extrabold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume
            </button>
            {onRematch && (
              <button
                type="button"
                onClick={onRematch}
                className="holo-action-btn py-2.5 px-3 rounded-xl text-white font-display text-xl font-extrabold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-amber-300" />
                Rematch
              </button>
            )}
            {onSelectFighters && (
              <button
                type="button"
                onClick={onSelectFighters}
                className="holo-action-btn py-2.5 px-3 rounded-xl text-white font-display text-xl font-extrabold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4 text-sky-300" />
                Fighters
              </button>
            )}
          </div>
        )}

        {/* Independent Audio Mixer */}
        <div className="rounded-xl bg-slate-950/60 border border-sky-300/20 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-sky-300 font-bold">
              Sound Mixer
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={!settings.muted}
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border cursor-pointer transition ${
                settings.muted
                  ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                  : 'bg-sky-500/20 border-sky-300/50 text-sky-100'
              }`}
            >
              {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {settings.muted ? 'Muted' : 'Sound On'}
            </button>
          </div>

          <VolumeSlider
            label="Master"
            hint="overall"
            value={settings.masterVolume}
            disabled={settings.muted}
            onChange={(masterVolume) => onUpdateSettings({ masterVolume })}
            onPreview={() => playUiTap()}
          />
          <VolumeSlider
            label="Combat Hits"
            hint="punches, kicks, blocks"
            value={settings.sfxVolume}
            disabled={settings.muted}
            onChange={(sfxVolume) => onUpdateSettings({ sfxVolume })}
            onPreview={() => playClayImpact(false)}
          />
          <VolumeSlider
            label="Bell & Crowd"
            hint="bell, taunts, KO horn"
            value={settings.crowdVolume}
            disabled={settings.muted}
            onChange={(crowdVolume) => onUpdateSettings({ crowdVolume })}
            onPreview={() => playTauntChime()}
          />
          <VolumeSlider
            label="Finishers"
            hint="special FX & impacts"
            value={settings.finisherVolume}
            disabled={settings.muted}
            onChange={(finisherVolume) => onUpdateSettings({ finisherVolume })}
            onPreview={() => playFinisherStart()}
          />
        </div>

        {/* Haptics & Immersive Fullscreen */}
        <div className="rounded-xl bg-slate-950/60 border border-sky-300/20 p-3.5 space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-sky-300 font-bold">
            Device &amp; Display
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Vibrate className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Haptic Feedback</div>
                <div className="text-[10px] text-sky-200/65">Vibrate on hits &amp; finishing moves</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              onClick={() => {
                const next = !settings.hapticsEnabled;
                onUpdateSettings({ hapticsEnabled: next });
                if (next) void triggerHaptic('hit', true);
              }}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold border shrink-0 cursor-pointer transition ${
                settings.hapticsEnabled
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-900 border-sky-300/20 text-sky-200/60'
              }`}
            >
              {settings.hapticsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-sky-300/15">
            <div className="flex items-center gap-2 min-w-0">
              {settings.fullscreenEnabled ? (
                <Minimize2 className="w-4 h-4 text-sky-300 shrink-0" />
              ) : (
                <Maximize2 className="w-4 h-4 text-sky-300 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Immersive Fullscreen</div>
                <div className="text-[10px] text-sky-200/65">Hide system bars for edge-to-edge cage view</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.fullscreenEnabled}
              onClick={() => onToggleFullscreen(!settings.fullscreenEnabled)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold border shrink-0 cursor-pointer transition ${
                settings.fullscreenEnabled
                  ? 'bg-sky-500/25 border-sky-300/60 text-sky-100'
                  : 'bg-slate-900 border-sky-300/20 text-sky-200/60'
              }`}
            >
              {settings.fullscreenEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="text-center text-[10px] font-mono text-sky-200/50">
          Offline 1 vs CPU ready · Portrait &amp; Landscape supported
        </div>
      </div>
    </div>
  );
}
