// Offline Web Audio synthesizer with independent volume channels (sfx, crowd, finisher).
import { DEFAULT_GAME_SETTINGS, effectiveChannelVolume } from './gameSettings';
import type { GameSettings, SoundChannel } from './gameSettings';
import type { Fx } from '../game/roster';

let audioCtx: AudioContext | null = null;
let currentSettings: GameSettings = { ...DEFAULT_GAME_SETTINGS };

export function setAudioSettings(settings: GameSettings): void {
  currentSettings = { ...settings };
}

export function getAudioSettings(): GameSettings {
  return currentSettings;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function channelGain(channel: SoundChannel): number {
  return effectiveChannelVolume(currentSettings, channel);
}

function playTone(
  ctx: AudioContext,
  opts: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    startTime: number;
    duration: number;
    peakGain: number;
  }
): void {
  if (opts.peakGain <= 0.0005) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.startFreq, opts.startTime);
  if (opts.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), opts.startTime + opts.duration);
  }
  gain.gain.setValueAtTime(opts.peakGain, opts.startTime);
  gain.gain.exponentialRampToValueAtTime(0.0005, opts.startTime + opts.duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(opts.startTime);
  osc.stop(opts.startTime + opts.duration + 0.02);
}

function playNoiseBurst(ctx: AudioContext, startTime: number, duration: number, peakGain: number, filterFreq = 900): void {
  if (peakGain <= 0.0005) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peakGain, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(startTime);
  source.stop(startTime + duration + 0.02);
}

export function playUiTap(): void {
  const vol = channelGain('sfx');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, {
    type: 'sine',
    startFreq: 660,
    endFreq: 440,
    startTime: ctx.currentTime,
    duration: 0.06,
    peakGain: 0.08 * vol,
  });
}

export function playBlockClank(): void {
  const vol = channelGain('sfx');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, { type: 'square', startFreq: 320, endFreq: 190, startTime: now, duration: 0.11, peakGain: 0.11 * vol });
  playTone(ctx, { type: 'triangle', startFreq: 640, endFreq: 420, startTime: now + 0.02, duration: 0.1, peakGain: 0.09 * vol });
}

export function playRingBell(): void {
  const vol = channelGain('crowd');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 1320, 1760].forEach((freq, i) => {
    playTone(ctx, {
      type: i === 0 ? 'triangle' : 'sine',
      startFreq: freq,
      startTime: now,
      duration: 0.9,
      peakGain: (0.14 / (i + 1)) * vol,
    });
  });
}

export function playClayImpact(heavy = false, channel: SoundChannel = 'sfx'): void {
  const vol = channelGain(channel);
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    type: 'sawtooth',
    startFreq: heavy ? 140 : 210,
    endFreq: 36,
    startTime: now,
    duration: heavy ? 0.24 : 0.14,
    peakGain: (heavy ? 0.22 : 0.14) * vol,
  });
  playNoiseBurst(ctx, now, heavy ? 0.14 : 0.08, (heavy ? 0.12 : 0.07) * vol, heavy ? 520 : 950);
}

export function playTauntChime(): void {
  const vol = channelGain('crowd');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 554.37, 659.25].forEach((freq, idx) => {
    playTone(ctx, {
      type: 'triangle',
      startFreq: freq,
      startTime: now + idx * 0.06,
      duration: 0.25,
      peakGain: 0.09 * vol,
    });
  });
}

export function playKoHorn(): void {
  const vol = channelGain('crowd');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [220, 277.18, 329.63].forEach((freq) => {
    playTone(ctx, {
      type: 'sawtooth',
      startFreq: freq,
      startTime: now,
      duration: 0.65,
      peakGain: 0.09 * vol,
    });
  });
}

export function playFinisherStart(): void {
  const vol = channelGain('finisher');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [220, 330, 440, 660].forEach((freq, idx) => {
    playTone(ctx, {
      type: 'sawtooth',
      startFreq: freq,
      endFreq: freq * 1.15,
      startTime: now + idx * 0.08,
      duration: 0.32,
      peakGain: 0.09 * vol,
    });
  });
}

export function playFinisherBeatFx(fx: Fx[]): void {
  const vol = channelGain('finisher');
  if (vol <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (fx.includes('impact') || fx.includes('shake')) {
    playClayImpact(true, 'finisher');
  }
  if (fx.includes('screech')) {
    playTone(ctx, { type: 'sawtooth', startFreq: 1200, endFreq: 1950, startTime: now, duration: 0.45, peakGain: 0.1 * vol });
    playTone(ctx, { type: 'square', startFreq: 960, endFreq: 1580, startTime: now + 0.06, duration: 0.38, peakGain: 0.06 * vol });
  }
  if (fx.includes('slurp')) {
    playTone(ctx, { type: 'sine', startFreq: 240, endFreq: 920, startTime: now, duration: 0.35, peakGain: 0.12 * vol });
    playNoiseBurst(ctx, now + 0.05, 0.25, 0.08 * vol, 1400);
  }
  if (fx.includes('pill')) {
    playTone(ctx, { type: 'triangle', startFreq: 780, endFreq: 190, startTime: now, duration: 0.28, peakGain: 0.12 * vol });
  }
  if (fx.includes('rainbowSmoke') || fx.includes('greenSmoke') || fx.includes('stink')) {
    playNoiseBurst(ctx, now, 0.42, 0.11 * vol, fx.includes('stink') ? 380 : 1100);
  }
  if (fx.includes('mouth')) {
    playTone(ctx, { type: 'sawtooth', startFreq: 160, endFreq: 55, startTime: now, duration: 0.38, peakGain: 0.15 * vol });
  }
  if (fx.includes('puddle') || fx.includes('ash')) {
    playTone(ctx, { type: 'sine', startFreq: 320, endFreq: 95, startTime: now, duration: 0.4, peakGain: 0.11 * vol });
  }
  if (fx.includes('glow')) {
    playTone(ctx, { type: 'sine', startFreq: 520, endFreq: 880, startTime: now, duration: 0.45, peakGain: 0.08 * vol });
  }
}
