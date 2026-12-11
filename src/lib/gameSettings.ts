// Persistent mobile & fight settings (audio mixer, haptics, immersive fullscreen).

export const GAME_SETTINGS_KEY = 'hfc:mobile-settings:v1';

export type SoundChannel = 'sfx' | 'crowd' | 'finisher';

export interface GameSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1 — punches, kicks, blocks, UI taps
  crowdVolume: number; // 0..1 — ring bell, taunts, KO horn
  finisherVolume: number; // 0..1 — finisher launches and special FX
  muted: boolean;
  hapticsEnabled: boolean;
  fullscreenEnabled: boolean;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  masterVolume: 0.85,
  sfxVolume: 0.9,
  crowdVolume: 0.75,
  finisherVolume: 0.95,
  muted: false,
  hapticsEnabled: true,
  fullscreenEnabled: false,
};

export function clampVolume(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

export function effectiveChannelVolume(settings: GameSettings, channel: SoundChannel): number {
  if (settings.muted) return 0;
  const channelLevel =
    channel === 'sfx'
      ? settings.sfxVolume
      : channel === 'crowd'
        ? settings.crowdVolume
        : settings.finisherVolume;
  return clampVolume(settings.masterVolume, 0) * clampVolume(channelLevel, 0);
}

export function loadGameSettings(defaultFullscreen = false): GameSettings {
  const defaults: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    fullscreenEnabled: defaultFullscreen,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(GAME_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      masterVolume: clampVolume(parsed.masterVolume, defaults.masterVolume),
      sfxVolume: clampVolume(parsed.sfxVolume, defaults.sfxVolume),
      crowdVolume: clampVolume(parsed.crowdVolume, defaults.crowdVolume),
      finisherVolume: clampVolume(parsed.finisherVolume, defaults.finisherVolume),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : defaults.hapticsEnabled,
      fullscreenEnabled:
        typeof parsed.fullscreenEnabled === 'boolean' ? parsed.fullscreenEnabled : defaults.fullscreenEnabled,
    };
  } catch {
    return defaults;
  }
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAME_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable */
  }
}
