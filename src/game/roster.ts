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

export type Fx =
  | 'glow' | 'rainbowSmoke' | 'greenSmoke' | 'impact' | 'puddle' | 'ash' | 'pipe' | 'barrels' | 'shake'
  | 'mouth' | 'stink' | 'pill' | 'screech' | 'slurp';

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
  team: 'hippies' | 'villains';
  finisher: { name: string; beats: Beat[] };
}

// Stand-in clay art for fighters whose concept sheets haven't arrived yet.
const svgUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
function standInBody(color: string): string {
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="400" viewBox="0 0 200 400"><defs><radialGradient id="g" cx="35%" cy="30%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs>` +
      `<g fill="${color}" stroke="#1a1a1a" stroke-width="4"><rect x="62" y="250" width="30" height="140" rx="14"/><rect x="108" y="250" width="30" height="140" rx="14"/><path d="M40 150 Q100 110 160 150 L170 270 Q100 290 30 270 Z"/><rect x="18" y="150" width="26" height="110" rx="13"/><rect x="156" y="150" width="26" height="110" rx="13"/><circle cx="100" cy="80" r="58"/></g>` +
      `<g fill="url(#g)"><circle cx="100" cy="80" r="58"/><path d="M40 150 Q100 110 160 150 L170 270 Q100 290 30 270 Z"/></g>` +
      `<text x="100" y="102" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="64" fill="#1a1a1a" opacity=".55">?</text></svg>`
  );
}
function standInFace(color: string, initials: string): string {
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#20142c"/><circle cx="50" cy="55" r="38" fill="${color}" stroke="#111" stroke-width="3"/>` +
      `<text x="50" y="68" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="34" fill="#111">${initials}</text></svg>`
  );
}

export const ROSTER: GameFighter[] = [
  {
    id: 'jonny-potseed',
    name: 'Jonny Potseed',
    tagline: 'The Cosmic Comic',
    body: jonnyBody,
    face: jonnyFace,
    color: '#7ED957',
    team: 'hippies',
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
    team: 'hippies',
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
    team: 'hippies',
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
    team: 'hippies',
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
  {
    id: 'orca-winfrey',
    name: 'Orca Winfrey',
    tagline: 'The Talk Show Titan',
    body: standInBody('#B5651D'),
    face: standInFace('#B5651D', 'OW'),
    color: '#C084FC',
    team: 'villains',
    finisher: {
      name: 'YOU Get Swallowed!',
      beats: [
        {
          ms: 1700,
          caption: '{A} looks under the seat. {V} looks under the seat. Uh oh.',
          a: { x: 8, scaleX: 1.05 },
          bubble: { who: 'A', text: 'YOU get swallowed! And YOU get swallowed!' },
        },
        {
          ms: 1900,
          caption: "{A}'s jaw unhinges like a clay python!",
          a: { x: 14, scaleY: 1.08 },
          v: { x: -12, y: -40, rotate: -25, scaleX: 0.7, scaleY: 0.7 },
          fx: ['mouth'],
        },
        {
          ms: 2400,
          caption: '{V} has been swallowed whole. Studio audience goes wild.',
          a: { x: 6, scaleX: 1.35, scaleY: 0.95 },
          v: { x: -30, y: -60, scaleX: 0.05, scaleY: 0.05, opacity: 0 },
          fx: ['shake'],
          bubble: { who: 'A', text: 'BURRRP! Everybody gets dessert!' },
        },
      ],
    },
  },
  {
    id: 'shitler-family',
    name: 'The Shitler Family',
    tagline: 'Proud Pharmacy Owners',
    body: standInBody('#8B6B4A'),
    face: standInFace('#8B6B4A', 'SF'),
    color: '#A3E635',
    team: 'villains',
    finisher: {
      name: 'OxyDeath',
      beats: [
        {
          ms: 1800,
          caption: 'The Shitler Family exhales. One whiff and {V} is full of it.',
          a: { x: 8 },
          v: { rotate: 8, filter: 'sepia(0.8) hue-rotate(20deg)' },
          fx: ['stink'],
          bubble: { who: 'V', text: 'Is that... the family business?' },
        },
        {
          ms: 1500,
          caption: '{V} passes out cold.',
          v: { x: -12, y: 10, rotate: 75, filter: 'sepia(0.8) hue-rotate(20deg)' },
          fx: ['shake'],
        },
        {
          ms: 2400,
          caption: 'Blowgun! A pill the size of a canoe! OXYDEATH!',
          a: { x: 4 },
          v: { x: -12, y: 10, rotate: 80, scaleX: 1.2, scaleY: 0.8, filter: 'grayscale(1)' },
          fx: ['pill', 'impact'],
          bubble: { who: 'A', text: 'Take two thousand and call us never.' },
        },
      ],
    },
  },
  {
    id: 'shillery-clifton',
    name: 'Shillery Clifton',
    tagline: 'The Pantsuit Predator',
    body: standInBody('#3B82F6'),
    face: standInFace('#3B82F6', 'SC'),
    color: '#60A5FA',
    team: 'villains',
    finisher: {
      name: 'The Skin Suit',
      beats: [
        {
          ms: 1800,
          caption: '{A} lets out a screech that cracks the cage.',
          a: { scaleX: 1.08, scaleY: 1.04 },
          v: { rotate: 6, filter: 'brightness(1.4)' },
          fx: ['screech', 'shake'],
          bubble: { who: 'A', text: 'EEEEEEEEEEEE!' },
        },
        {
          ms: 1800,
          caption: '{A} peels {V} like a clay banana. Zzzzip!',
          a: { x: 22 },
          v: { scaleX: 0.08, rotate: 0, filter: 'brightness(0.8)' },
          fx: ['impact'],
        },
        {
          ms: 2400,
          caption: "{A} is now wearing {V}. It's a look.",
          a: { x: 10, filter: 'hue-rotate(140deg) saturate(1.5)' },
          v: { opacity: 0 },
          bubble: { who: 'A', text: 'New pantsuit. Thoughts?' },
        },
      ],
    },
  },
  {
    id: 'fellen',
    name: 'Fellen',
    tagline: 'Be Kind (Terms Apply)',
    body: standInBody('#F5D0A9'),
    face: standInFace('#F5D0A9', 'F'),
    color: '#FBBF24',
    team: 'villains',
    finisher: {
      name: 'Snacks, Anyone?',
      beats: [
        {
          ms: 1700,
          caption: '{A} dances over, all smiles. Never trust the dance.',
          a: { x: 16, rotate: 6 },
          bubble: { who: 'A', text: 'Be kind to one another!' },
        },
        {
          ms: 2000,
          caption: '{A} slurps every drop of moisture out of {V}!',
          a: { x: 18, scaleX: 1.1 },
          v: { scaleX: 0.55, scaleY: 0.85, filter: 'sepia(1) brightness(0.7) contrast(1.3)' },
          fx: ['slurp'],
        },
        {
          ms: 2400,
          caption: '{V} is now a raisin.',
          a: { x: 10 },
          v: { scaleX: 0.18, scaleY: 0.15, filter: 'sepia(1) brightness(0.4) contrast(1.5)' },
          bubble: { who: 'A', text: 'Snacks, anyone?' },
        },
      ],
    },
  },
];

export function fighterById(id: string): GameFighter {
  return ROSTER.find((f) => f.id === id) ?? ROSTER[0];
}
