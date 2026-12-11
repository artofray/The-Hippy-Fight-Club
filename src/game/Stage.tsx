// The Shady Acres stage: background, both fighters, hit effects and finisher effects.
import { motion, AnimatePresence, useAnimate } from 'motion/react';
import { useEffect, useState } from 'react';
import arenaImg from '../assets/game/arena.jpg';
import type { Fx, GameFighter, Pose } from './roster';

export type Side = 'left' | 'right';
export type Action = 'idle' | 'lunge' | 'hit' | 'block' | 'taunt';

export interface StageProps {
  left: GameFighter;
  right: GameFighter;
  actions: Record<Side, Action>;
  /** Bumped on every turn so repeated actions replay. */
  tick: number;
  labels: Partial<Record<Side, string>>;
  damage: Partial<Record<Side, number>>;
  impactWord: string | null;
  /** Finisher in progress: who attacks, and the current beat's poses and effects. */
  finisher: null | {
    attacker: Side;
    a?: Pose;
    v?: Pose;
    fx: Fx[];
    bubble?: { side: Side; text: string };
    beatKey: number;
  };
}

function poseToTarget(p: Pose | undefined, stageW: number, victim: boolean) {
  const sign = victim ? -1 : 1;
  return {
    x: ((p?.x ?? 0) / 100) * stageW * sign,
    y: p?.y ?? 0,
    rotate: (p?.rotate ?? 0) * sign,
    scaleX: p?.scaleX ?? 1,
    scaleY: p?.scaleY ?? 1,
    opacity: p?.opacity ?? 1,
    filter: p?.filter ?? 'none',
  };
}

function actionTarget(a: Action, stageW: number) {
  switch (a) {
    case 'lunge':
      return { x: [0, stageW * 0.16, 0], rotate: [0, 8, 0], transition: { duration: 0.45 } };
    case 'hit':
      return {
        x: [0, -stageW * 0.05, 0],
        rotate: [0, -7, 0],
        filter: ['none', 'brightness(2.2) saturate(0.4)', 'none'],
        transition: { duration: 0.45, delay: 0.15 },
      };
    case 'block':
      return { scaleX: [1, 0.9, 1], x: [0, -stageW * 0.015, 0], transition: { duration: 0.45 } };
    case 'taunt':
      return { y: [0, -26, 0, -14, 0], rotate: [0, -6, 6, -4, 0], transition: { duration: 0.6 } };
    default:
      return { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'none' };
  }
}

function FighterSprite({
  fighter,
  side,
  stageW,
  action,
  tick,
  pose,
  victim,
}: {
  fighter: GameFighter;
  side: Side;
  stageW: number;
  action: Action;
  tick: number;
  pose: Pose | undefined | null;
  victim: boolean;
}) {
  const target = pose !== null ? { ...poseToTarget(pose, stageW, victim), transition: { duration: 0.7, ease: 'easeInOut' } } : actionTarget(action, stageW);
  return (
    <div
      className="absolute bottom-[30%] sm:bottom-[27%] md:bottom-[29%] h-[42%] sm:h-[46%] md:h-[48%] flex items-end justify-center"
      style={{
        [side]: '3%',
        width: '44%',
        transform: side === 'right' ? 'scaleX(-1)' : undefined,
        zIndex: victim ? 2 : 3,
      }}
    >
      <motion.div
        key={pose !== null ? 'finisher' : `${action}-${tick}`}
        className="h-full flex items-end justify-center origin-bottom"
        animate={target}
      >
        {/* Idle clay wobble */}
        <motion.img
          src={fighter.body}
          alt={fighter.name}
          draggable={false}
          className="max-h-full max-w-full object-contain select-none pointer-events-none drop-shadow-[0_12px_10px_rgba(0,0,0,0.6)]"
          style={{ transformOrigin: 'bottom center' }}
          animate={{ scaleY: [1, 1.018, 1], scaleX: [1, 0.992, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>
    </div>
  );
}

function Smoke({ x, colors, size = 1 }: { x: string; colors: string[]; size?: number }) {
  return (
    <>
      {colors.map((c, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: x,
            top: `${30 + (i % 3) * 8}%`,
            width: 90 * size,
            height: 90 * size,
            background: `radial-gradient(circle, ${c} 0%, transparent 70%)`,
            filter: 'blur(4px)',
            zIndex: 5,
          }}
          initial={{ scale: 0, opacity: 0, x: '-50%' }}
          animate={{ scale: [0, 1.6, 2.2], opacity: [0, 0.95, 0.7], x: ['-50%', `${-50 + (i - colors.length / 2) * 30}%`] }}
          transition={{ duration: 1.6, delay: i * 0.08 }}
        />
      ))}
    </>
  );
}

function FxLayer({ fx, attacker, beatKey }: { fx: Fx[]; attacker: Side; beatKey: number }) {
  const vx = attacker === 'left' ? '72%' : '28%';
  const ax = attacker === 'left' ? '28%' : '72%';
  const mid = '50%';
  return (
    <div key={beatKey} className="absolute inset-0 pointer-events-none">
      {fx.includes('glow') && (
        <motion.div
          className="absolute rounded-full"
          style={{ left: `calc(${ax} - 110px)`, top: '15%', width: 220, height: 220, background: 'radial-gradient(circle, rgba(124,255,107,0.55), transparent 70%)', zIndex: 1 }}
          animate={{ scale: [0.6, 1.2, 1], opacity: [0, 1, 0.8] }}
          transition={{ duration: 1 }}
        />
      )}
      {fx.includes('rainbowSmoke') && (
        <Smoke x={vx} colors={['#ff4d6d', '#ffb703', '#ffe66d', '#7cff6b', '#4cc9f0', '#b388ff', '#ff70d8']} />
      )}
      {fx.includes('greenSmoke') && <Smoke x={mid} colors={['#9be15d', '#c7f2a4', '#cfd8c4', '#9be15d', '#e7f5dc']} size={1.4} />}
      {fx.includes('impact') && (
        <motion.div
          className="absolute"
          style={{ left: `calc(${vx} - 80px)`, top: '28%', width: 160, height: 160, zIndex: 6, background: '#FFE14D', clipPath: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)' }}
          animate={{ scale: [0, 1.4, 1.1], rotate: [0, 20, 10] }}
          transition={{ duration: 0.5 }}
        />
      )}
      {fx.includes('puddle') && (
        <motion.div
          className="absolute rounded-[50%]"
          style={{ left: `calc(${vx} - 110px)`, bottom: '28%', width: 220, height: 46, zIndex: 1, background: 'conic-gradient(#ff4d6d,#ffb703,#ffe66d,#7cff6b,#4cc9f0,#b388ff,#ff70d8,#ff4d6d)', filter: 'blur(1px)' }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: [0, 1.1, 1], rotate: [0, 8, 0] }}
          transition={{ duration: 1.2 }}
        />
      )}
      {fx.includes('ash') && (
        <>
          <motion.div
            className="absolute"
            style={{ left: `calc(${vx} - 75px)`, bottom: '29%', width: 150, height: 60, zIndex: 1, background: 'radial-gradient(ellipse at 50% 100%, #8f8f8f 0%, #5d5d5d 60%, transparent 72%)' }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.9, delay: 0.4 }}
          />
          {Array.from({ length: 14 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1.5 h-1.5 rounded-full bg-neutral-400"
              style={{ left: `calc(${vx} + ${(i - 7) * 9}px)`, top: '30%', zIndex: 2 }}
              animate={{ y: [0, 160 + (i % 4) * 20], opacity: [1, 0.2] }}
              transition={{ duration: 1.1, delay: i * 0.04 }}
            />
          ))}
        </>
      )}
      {fx.includes('pipe') && (
        <motion.svg
          viewBox="0 0 120 60"
          className="absolute"
          style={{ left: attacker === 'left' ? 'calc(40% - 65px)' : 'calc(60% - 65px)', top: '30%', width: 130, zIndex: 6, scaleX: attacker === 'left' ? 1 : -1 }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
        >
          <path d="M10 18 Q60 30 82 26 L82 44 Q50 48 8 26 Z" fill="#6b3f22" stroke="#3b220f" strokeWidth="3" />
          <rect x="78" y="8" width="34" height="42" rx="8" fill="#8a5530" stroke="#3b220f" strokeWidth="3" />
          <ellipse cx="95" cy="10" rx="15" ry="5" fill="#2a170a" />
        </motion.svg>
      )}
      {fx.includes('mouth') && (
        <motion.div
          className="absolute rounded-[50%] border-4 border-[#5b1a1a] overflow-hidden"
          style={{ left: attacker === 'left' ? 'calc(36% - 80px)' : 'calc(64% - 80px)', top: '18%', width: 160, height: 130, zIndex: 6, background: 'radial-gradient(ellipse at 50% 60%, #120202 40%, #5b1a1a 75%)' }}
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.2, 1] }}
          transition={{ duration: 0.5 }}
        >
          <div className="absolute top-0 inset-x-4 h-4" style={{ background: 'repeating-linear-gradient(90deg,#fff 0 14px,transparent 14px 20px)' }} />
          <div className="absolute bottom-0 inset-x-4 h-4" style={{ background: 'repeating-linear-gradient(90deg,#fff 0 14px,transparent 14px 20px)' }} />
        </motion.div>
      )}
      {fx.includes('stink') && <Smoke x={mid} colors={['#7a5a2e', '#9c7a3c', '#5e4420', '#a8893f', '#6b4f26']} size={1.5} />}
      {fx.includes('pill') && (
        <motion.div
          className="absolute rounded-full border-2 border-black overflow-hidden flex"
          style={{ top: '62%', width: 110, height: 40, zIndex: 7 }}
          initial={{ left: `calc(${ax} - 55px)`, rotate: -10 }}
          animate={{ left: `calc(${vx} - 55px)`, rotate: 20 }}
          transition={{ duration: 0.35, ease: 'easeIn' }}
        >
          <div className="w-1/2 h-full bg-red-600" />
          <div className="w-1/2 h-full bg-white text-[9px] font-black text-black flex items-center justify-center">OXY</div>
        </motion.div>
      )}
      {fx.includes('screech') &&
        [0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border-4 border-white/80"
            style={{ left: `calc(${ax} - 40px)`, top: '20%', width: 80, height: 80, zIndex: 6 }}
            animate={{ scale: [0.3, 4], opacity: [1, 0] }}
            transition={{ duration: 0.9, delay: i * 0.25, repeat: 1 }}
          />
        ))}
      {fx.includes('slurp') &&
        Array.from({ length: 12 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-3 h-4 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-sky-400"
            style={{ top: `${30 + (i % 4) * 6}%`, zIndex: 6 }}
            initial={{ left: vx, opacity: 0 }}
            animate={{ left: [vx, ax], opacity: [0, 1, 0] }}
            transition={{ duration: 0.7, delay: i * 0.12 }}
          />
        ))}
      {fx.includes('barrels') &&
        [0, 1].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-md border-2 border-[#3b220f]"
            style={{
              [attacker === 'left' ? 'right' : 'left']: `${2 + i * 13}%`,
              bottom: '29%',
              width: 52,
              height: 66,
              zIndex: 4,
              background: 'repeating-linear-gradient(to bottom,#7a4a26 0 18px,#3b220f 18px 22px)',
            }}
            animate={{ rotate: [0, i ? -25 : 30, i ? -80 : 70], x: [0, i ? -10 : 14] }}
            transition={{ duration: 0.7, delay: 0.35 }}
          />
        ))}
    </div>
  );
}

export default function Stage(props: StageProps) {
  const [ref, animate] = useAnimate<HTMLDivElement>();
  const [stageW, setStageW] = useState(360);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const f = props.finisher;
  const shaking = (f?.fx.includes('shake') ?? false) || props.impactWord !== null;
  const shakeKey = shaking ? `${props.tick}-${f?.beatKey ?? 0}` : '';
  useEffect(() => {
    if (shakeKey && ref.current) animate(ref.current, { x: [0, -8, 8, -5, 0] }, { duration: 0.35 });
  }, [shakeKey]);
  const sideProps = (side: Side) => {
    const isAttacker = f?.attacker === side;
    const isVictim = f !== null && !isAttacker;
    return {
      pose: f ? (isAttacker ? f.a : f.v) : null,
      victim: isVictim,
    };
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{
        background: `linear-gradient(rgba(0,0,0,0.05) 38%, rgba(0,0,0,0.45)), url(${arenaImg}) center 62% / cover no-repeat, #120b24`,
      }}
    >
      {/* Centered octagon playfield so fighters stay proportional on phones and wide screens */}
      <div ref={ref} className="relative w-full h-full max-w-4xl mx-auto">
        <FighterSprite fighter={props.left} side="left" stageW={stageW} action={props.actions.left} tick={props.tick} {...sideProps('left')} />
        <FighterSprite fighter={props.right} side="right" stageW={stageW} action={props.actions.right} tick={props.tick} {...sideProps('right')} />

        {f && <FxLayer fx={f.fx} attacker={f.attacker} beatKey={f.beatKey} />}

        {/* Move labels and damage numbers */}
        {(['left', 'right'] as Side[]).map((side) => (
          <AnimatePresence key={`lbl-${side}-${props.tick}`}>
            {props.labels[side] && (
              <motion.div
                className="absolute top-[22%] px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-sky-300/40 text-sky-100 font-display text-lg tracking-wider z-10 shadow-md"
                style={{ [side]: '12%' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {props.labels[side]}
              </motion.div>
            )}
            {!!props.damage[side] && (
              <motion.div
                className="absolute top-[30%] font-display text-4xl sm:text-5xl font-extrabold text-red-400 z-10 [text-shadow:0_3px_0_#000]"
                style={{ [side]: '22%' }}
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: [0, 1, 1, 0], y: -50 }}
                transition={{ duration: 1, delay: 0.2 }}
              >
                -{props.damage[side]}
              </motion.div>
            )}
          </AnimatePresence>
        ))}

        {props.impactWord && (
          <motion.div
            key={`impact-${props.tick}`}
            className="absolute left-1/2 top-[34%] font-display font-extrabold text-5xl sm:text-6xl text-[#FFE14D] z-20 [text-shadow:0_4px_0_#7a1d00,0_0_20px_rgba(0,0,0,0.8)] whitespace-nowrap"
            initial={{ scale: 0, rotate: -20, x: '-50%' }}
            animate={{ scale: [0, 1.3, 1], rotate: [-20, 6, -4], x: '-50%' }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            {props.impactWord}
          </motion.div>
        )}

        {f?.bubble && (
          <motion.div
            key={`bubble-${f.beatKey}`}
            className="absolute top-[19%] max-w-[44%] bg-white text-black text-xs sm:text-sm font-bold rounded-2xl px-3 py-2 z-20 shadow-lg"
            style={{ [f.bubble.side]: '5%' }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {f.bubble.text}
          </motion.div>
        )}
      </div>
    </div>
  );
}
