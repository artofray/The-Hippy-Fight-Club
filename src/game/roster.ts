// Playable fighters for the mobile Fight mode, with their scripted finishers.
// Art is cut from Ray's concept sheets (src/assets/game).
import eddieBody from '../assets/game/eddie.png';
import eddieFace from '../assets/game/eddie-face.jpg';
import ganjaBody from '../assets/game/ganja.png';
import ganjaFace from '../assets/game/ganja-face.jpg';
import gracieBody from '../assets/game/gracie.png';
import gracieFace from '../assets/game/gracie-face.jpg';
import jonnyBody from '../assets/game/jonny.png';
import jonnyFace from '../assets/game/jonny-face.jpg';

/**
 * A fighter's pose during a finisher beat.
 * x: % of stage width, positive = toward the opponent (attacker) or knocked away (victim).
 * rotate: degrees, positive = leaning toward the opponent / falling away.
 */
export interface Pose {
  x?: number;
  y?: number;
  rotate?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
  filter?: string;
}

export type Fx = 'glow' | 'rainbowSmoke' | 'greenSmoke' | 'impact' | 'puddle' | 'ash' | 'pipe' | 'barrels' | 'shake';

export interface Beat {
  ms: number;
  /** Announcer caption. {A} = attacker name, {V} = victim name. */
  caption: string;
  bubble?: { who: 'A' | 'V'; text: string };
  a?: Pose;
  v?: Pose;
  fx?: Fx[];
}

export interface GameFighter {
  id: string;
  name: string;
  tagline: string;
  body: string;
  face: string;
  /** Accent color for HUD and buttons. */
  color: string;
  finisher: { name: string; beats: Beat[] };
}

export const ROSTER: GameFighter[] = [
  {
    id: 'jonny-potseed',
    name: 'Jonny Potseed',
    tagline: 'The Cosmic Comic',
    body: jonnyBody,
    face: jonnyFace,
    color: '#7ED957',
    finisher: {
      name: 'The Enlightenment Slam',
      beats: [
        {
          ms: 1700,
          caption: "{A}'s eyes start glowing. Uh oh.",
          a: { x: 8, filter: 'drop-shadow(0 0 18px #7CFF6B) brightness(1.15)' },
          fx: ['glow'],
          bubble: { who: 'A', text: 'Let me show you something, man...' },
        },
        {
          ms: 1900,
          caption: '{A} blows a cloud of cosmic rainbow smoke in their face!',
          a: { x: 12, filter: 'drop-shadow(0 0 18px #7CFF6B) brightness(1.15)' },
          v: { rotate: -6, filter: 'hue-rotate(90deg) saturate(2)' },
          fx: ['rainbowSmoke'],
        },
        {
          ms: 2400,
          caption: '{V} melts into a puddle of tie-dye goo!',
          a: { x: 4 },
          v: { scaleY: 0.08, scaleX: 1.6, y: 10, filter: 'hue-rotate(200deg) saturate(3) blur(1px)' },
          fx: ['puddle'],
          bubble: { who: 'V', text: 'Far... out...' },
        },
      ],
    },
  },
  {
    id: 'gracie-omalley',
    name: "Gracie O'Malley",
    tagline: 'The Pirate Queen',
    body: gracieBody,
    face: gracieFace,
    color: '#E5533D',
    finisher: {
      name: 'The Over-the-Shoulder Boulder Holder Slobber Knocker',
      beats: [
        {
          ms: 1500,
          caption: '{A} takes a running leap off the turnbuckle!',
          a: { x: 20, y: -120, rotate: 12 },
          bubble: { who: 'A', text: 'Yo ho HO!' },
        },
        {
          ms: 1600,
          caption: 'SLOBBER KNOCKER!',
          a: { x: 26, y: 0, rotate: 18 },
          v: { x: 4, rotate: 20, filter: 'brightness(1.6)' },
          fx: ['impact', 'shake'],
        },
        {
          ms: 2400,
          caption: '{V} sails into the rum barrels. Ouch.',
          a: { x: 8, rotate: 0 },
          v: { x: 38, y: 60, rotate: 160, scaleX: 0.85, scaleY: 0.85 },
          fx: ['barrels'],
          bubble: { who: 'V', text: 'K.O. ...' },
        },
      ],
    },
  },
  {
    id: 'ganja-girl',
    name: 'Ganja Girl',
    tagline: 'The Cosmic Partner',
    body: ganjaBody,
    face: ganjaFace,
    color: '#B6D94C',
    finisher: {
      name: 'The Lungs of Death',
      beats: [
        {
          ms: 1700,
          caption: '{A} takes the BIGGEST breath in Shady Acres history...',
          a: { scaleX: 1.14, scaleY: 1.06, filter: 'drop-shadow(0 0 14px #9BE15D)' },
          fx: ['glow'],
        },
        {
          ms: 1900,
          caption: 'LUNGS OF DEATH!',
          a: { x: 6, scaleX: 0.96 },
          v: { x: 6, rotate: 10, filter: 'grayscale(0.6) brightness(0.8)' },
          fx: ['greenSmoke', 'shake'],
          bubble: { who: 'A', text: 'HHHHAAAAAAA!' },
        },
        {
          ms: 2400,
          caption: '{V} is now a tidy little pile of ash.',
          v: { scaleY: 0.05, y: 20, opacity: 0, filter: 'grayscale(1) brightness(0.6)' },
          fx: ['ash'],
          bubble: { who: 'A', text: 'Ash!' },
        },
      ],
    },
  },
  {
    id: 'eddie-green-yeti',
    name: 'Eddie the Green Yeti',
    tagline: 'The Crypto-Hominid',
    body: eddieBody,
    face: eddieFace,
    color: '#3FBF8A',
    finisher: {
      name: 'Put That in Your Pipe',
      beats: [
        {
          ms: 1600,
          caption: '{A} scoops {V} up like a snack.',
          a: { x: 12 },
          v: { x: -8, y: -110, rotate: -20 },
          bubble: { who: 'V', text: 'Put me DOWN!' },
        },
        {
          ms: 1700,
          caption: '...and packs them into a giant clay pipe.',
          a: { x: 12 },
          v: { x: -16, y: -40, scaleX: 0.25, scaleY: 0.25, rotate: -90 },
          fx: ['pipe'],
        },
        {
          ms: 2500,
          caption: 'Put THAT in your pipe and smoke it!',
          a: { x: 12 },
          v: { opacity: 0, scaleX: 0.1, scaleY: 0.1, x: -16, y: -40 },
          fx: ['pipe', 'greenSmoke'],
          bubble: { who: 'V', text: 'My parts!' },
        },
      ],
    },
  },
];

export function fighterById(id: string): GameFighter {
  return ROSTER.find((f) => f.id === id) ?? ROSTER[0];
}
