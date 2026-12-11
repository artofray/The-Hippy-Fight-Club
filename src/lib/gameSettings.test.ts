import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampVolume, DEFAULT_GAME_SETTINGS, effectiveChannelVolume } from './gameSettings';

test('clampVolume keeps values inside 0..1 and handles invalid input', () => {
  assert.equal(clampVolume(0.5, 0.8), 0.5);
  assert.equal(clampVolume(-2, 0.8), 0);
  assert.equal(clampVolume(3.5, 0.8), 1);
  assert.equal(clampVolume(Number.NaN, 0.75), 0.75);
  assert.equal(clampVolume(undefined, 0.6), 0.6);
});

test('effectiveChannelVolume respects independent channels and master scaling', () => {
  const settings = {
    ...DEFAULT_GAME_SETTINGS,
    masterVolume: 0.5,
    sfxVolume: 0.8,
    crowdVolume: 0.4,
    finisherVolume: 1.0,
    muted: false,
  };
  assert.ok(Math.abs(effectiveChannelVolume(settings, 'sfx') - 0.4) < 1e-9);
  assert.ok(Math.abs(effectiveChannelVolume(settings, 'crowd') - 0.2) < 1e-9);
  assert.ok(Math.abs(effectiveChannelVolume(settings, 'finisher') - 0.5) < 1e-9);
});

test('muted silences every audio channel independently of slider values', () => {
  const settings = { ...DEFAULT_GAME_SETTINGS, muted: true };
  assert.equal(effectiveChannelVolume(settings, 'sfx'), 0);
  assert.equal(effectiveChannelVolume(settings, 'crowd'), 0);
  assert.equal(effectiveChannelVolume(settings, 'finisher'), 0);
});
