// Turn-based fight rules. Pure functions, no React, so they can be tested and
// later run on a PvP server unchanged.
//
// Each turn both fighters secretly pick a move, then they resolve together.
// The cycle: Punch beats Kick (stuffs it), Kick beats Block (guard crush),
// Block beats Punch (counter). Taunt fills the meter but leaves you open.

export type Move = 'punch' | 'kick' | 'block' | 'taunt';
export const MOVES: Move[] = ['punch', 'kick', 'block', 'taunt'];

export const MAX_HP = 100;
export const MAX_METER = 100;
/** Opponent HP at or below this lets a full meter trigger an early finisher. */
export const FINISH_HP = 30;

export interface FighterState {
  hp: number;
  meter: number;
}

export interface FightState {
  p1: FighterState;
  p2: FighterState;
  turn: number;
  /** Set when someone may finish the other. */
  finisher: null | 'p1' | 'p2';
}

export interface TurnResult {
  state: FightState;
  dmgToP1: number;
  dmgToP2: number;
  /** One-line play-by-play for the announcer box. */
  call: string;
}

const PUNCH = 8;
const KICK = 14;
const COUNTER = 5;
const TAUNT_TAKEN = 1.5;
const TAUNT_METER = 40;

export function newFight(): FightState {
  return { p1: { hp: MAX_HP, meter: 0 }, p2: { hp: MAX_HP, meter: 0 }, turn: 1, finisher: null };
}

/** Damage [toA, toB] when A plays `a` and B plays `b`. */
export function exchange(a: Move, b: Move): [number, number] {
  const hit = (m: Move) => (m === 'punch' ? PUNCH : m === 'kick' ? KICK : 0);
  if (a === b) return [hit(b), hit(a)];
  if (a === 'punch' && b === 'kick') return [0, PUNCH];
  if (a === 'kick' && b === 'punch') return [PUNCH, 0];
  if (a === 'punch' && b === 'block') return [COUNTER, 0];
  if (a === 'block' && b === 'punch') return [0, COUNTER];
  if (a === 'kick' && b === 'block') return [0, KICK];
  if (a === 'block' && b === 'kick') return [KICK, 0];
  if (a === 'taunt') return [Math.round(hit(b) * TAUNT_TAKEN), 0];
  if (b === 'taunt') return [0, Math.round(hit(a) * TAUNT_TAKEN)];
  return [0, 0]; // block vs taunt
}

const CALLS: Record<string, string> = {
  'punch-kick': '{A} stuffs the kick with a quick jab!',
  'punch-block': '{B} blocks and smacks {A} right back!',
  'kick-block': '{A} kicks straight through the guard!',
  'kick-punch': '{B} jabs first and the kick whiffs!',
  'punch-punch': 'Fists collide! Both fighters eat one!',
  'kick-kick': 'Double kick! Clay everywhere!',
  'block-block': 'Two turtles. The crowd boos.',
  'taunt-taunt': 'Both fighters strike a pose. Vibes are immaculate.',
  'block-taunt': '{B} taunts while {A} hides. Meter rising!',
  'punch-taunt': '{A} pops {B} mid-taunt!',
  'kick-taunt': '{A} boots {B} right in the monologue!',
};

function call(a: Move, b: Move, nameA: string, nameB: string): string {
  const key = `${a}-${b}`;
  if (CALLS[key]) return CALLS[key].replace(/\{A\}/g, nameA).replace(/\{B\}/g, nameB);
  const flipped = CALLS[`${b}-${a}`];
  return flipped ? flipped.replace(/\{A\}/g, nameB).replace(/\{B\}/g, nameA) : '';
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function meterGain(move: Move, dealt: number, taken: number): number {
  return (move === 'taunt' ? TAUNT_METER : 0) + (dealt > 0 ? 10 : 0) + (taken > 0 ? 5 : 0);
}

/** Who (if anyone) may finish: an opponent at 0 HP, or a full meter vs. a weak opponent. */
export function finisherFor(s: Pick<FightState, 'p1' | 'p2'>): null | 'p1' | 'p2' {
  if (s.p2.hp <= 0 && s.p1.hp > 0) return 'p1';
  if (s.p1.hp <= 0 && s.p2.hp > 0) return 'p2';
  if (s.p1.hp <= 0 && s.p2.hp <= 0) return null; // double KO is handled by the caller as a redo
  if (s.p1.meter >= MAX_METER && s.p2.hp <= FINISH_HP) return 'p1';
  if (s.p2.meter >= MAX_METER && s.p1.hp <= FINISH_HP) return 'p2';
  return null;
}

export function resolveTurn(s: FightState, m1: Move, m2: Move, name1 = 'P1', name2 = 'P2'): TurnResult {
  const [dmgToP1, dmgToP2] = exchange(m1, m2);
  let p1 = {
    hp: clamp(s.p1.hp - dmgToP1, 0, MAX_HP),
    meter: clamp(s.p1.meter + meterGain(m1, dmgToP2, dmgToP1), 0, MAX_METER),
  };
  let p2 = {
    hp: clamp(s.p2.hp - dmgToP2, 0, MAX_HP),
    meter: clamp(s.p2.meter + meterGain(m2, dmgToP1, dmgToP2), 0, MAX_METER),
  };
  // A double KO would leave nobody to perform a finisher: both stay up on 1 HP.
  if (p1.hp === 0 && p2.hp === 0) {
    p1 = { ...p1, hp: 1 };
    p2 = { ...p2, hp: 1 };
  }
  const next: FightState = { p1, p2, turn: s.turn + 1, finisher: null };
  next.finisher = finisherFor(next);
  return { state: next, dmgToP1, dmgToP2, call: call(m1, m2, name1, name2) };
}

/**
 * CPU pick. Mostly random with a little sense: it taunts when safe-ish, and
 * leans on the counter to whatever the player did last turn.
 */
export function cpuMove(s: FightState, playerLast: Move | null, rand: () => number = Math.random): Move {
  const counterTo: Record<Move, Move> = { punch: 'block', kick: 'punch', block: 'kick', taunt: 'kick' };
  const weights: Record<Move, number> = { punch: 3, kick: 3, block: 2, taunt: s.p2.meter < 60 ? 1.5 : 0.5 };
  if (playerLast) weights[counterTo[playerLast]] += 2.5;
  if (s.p1.hp <= FINISH_HP && s.p2.meter < MAX_METER) weights.taunt += 1.5;
  const total = MOVES.reduce((t, m) => t + weights[m], 0);
  let r = rand() * total;
  for (const m of MOVES) {
    r -= weights[m];
    if (r < 0) return m;
  }
  return 'punch';
}
