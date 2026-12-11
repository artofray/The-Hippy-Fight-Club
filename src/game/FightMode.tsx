// Mobile Fight mode: pick fighters, tap moves against the CPU, finish them.
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { playClayImpact, playKoHorn, playRingBell, playTauntChime } from '../lib/soundFx';
import { cpuMove, MAX_HP, MAX_METER, newFight, resolveTurn } from './engine';
import type { FightState, Move } from './engine';
import { fighterById, ROSTER } from './roster';
import type { GameFighter } from './roster';
import Stage from './Stage';
import type { Action, Side, StageProps } from './Stage';

type Screen = 'select' | 'fight' | 'finisher' | 'ko';

const MOVE_INFO: Record<Move, { label: string; icon: string; hint: string }> = {
  punch: { label: 'Punch', icon: '👊', hint: 'beats Kick' },
  kick: { label: 'Kick', icon: '🦶', hint: 'beats Block' },
  block: { label: 'Block', icon: '🛡️', hint: 'beats Punch' },
  taunt: { label: 'Taunt', icon: '😜', hint: 'fills meter, risky' },
};
const IMPACT_WORDS = ['THWACK!', 'SPLORT!', 'BONK!', 'SQUELCH!', 'KA-POW!', 'SPLAT!', 'WHUMP!'];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Bar({ value, max, color, reverse }: { value: number; max: number; color: string; reverse?: boolean }) {
  return (
    <div className="h-full w-full bg-black/60 rounded-full overflow-hidden border border-white/15">
      <div
        className={`h-full transition-all duration-500 ${reverse ? 'ml-auto' : ''}`}
        style={{ width: `${(value / max) * 100}%`, background: color }}
      />
    </div>
  );
}

function Hud({ fighter, hp, meter, side, label }: { fighter: GameFighter; hp: number; meter: number; side: Side; label: string }) {
  const hpColor = hp > 55 ? '#4ade80' : hp > 25 ? '#facc15' : '#ef4444';
  const right = side === 'right';
  return (
    <div className={`flex-1 min-w-0 flex items-center gap-2 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <img src={fighter.face} alt="" className="w-11 h-11 rounded-full object-cover border-2 shrink-0" style={{ borderColor: fighter.color }} />
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-bold truncate leading-tight">
          <span className="text-white/50">{label} · </span>
          {fighter.name}
        </div>
        <div className="h-3 mt-0.5">
          <Bar value={hp} max={MAX_HP} color={hpColor} reverse={right} />
        </div>
        <div className="h-1.5 mt-1">
          <Bar value={meter} max={MAX_METER} color={meter >= MAX_METER ? '#FFE14D' : '#c084fc'} reverse={right} />
        </div>
      </div>
    </div>
  );
}

function SelectScreen({ onFight }: { onFight: (p1: string, p2: string) => void }) {
  const [p1, setP1] = useState(ROSTER[0].id);
  const [p2, setP2] = useState('orca-winfrey');
  // Picking the fighter the other side has swaps the two, so no button is ever dead.
  const pick1 = (id: string) => (id === p2 && setP2(p1), setP1(id));
  const pick2 = (id: string) => (id === p1 && setP1(p2), setP2(id));
  const row = (value: string, set: (id: string) => void, tag: string, tagColor: string) => (
    <div className="grid grid-cols-4 gap-2">
      {ROSTER.map((f) => {
        const active = value === f.id;
        return (
          <button
            key={f.id}
            onClick={() => set(f.id)}
            className={`relative rounded-xl overflow-hidden border-4 transition ${active ? '' : 'border-transparent opacity-60'}`}
            style={active ? { borderColor: tagColor } : undefined}
            aria-label={`${tag}: ${f.name}`}
          >
            <img src={f.face} alt="" className="w-full aspect-square object-cover" />
            <div className="absolute bottom-0 inset-x-0 bg-black/70 text-[10px] font-bold py-0.5 truncate px-1">{f.name.replace(/^The /, '').split(' ')[0]}</div>
          </button>
        );
      })}
    </div>
  );
  const a = fighterById(p1);
  const b = fighterById(p2);
  return (
    <div className="flex-1 flex flex-col gap-4 px-4 py-5 overflow-y-auto">
      <div className="text-center">
        <div className="font-display text-4xl font-extrabold tracking-wider">HIPPY FIGHT CLUB</div>
        <div className="text-white/60 text-sm">Live from Shady Acres</div>
      </div>
      <div>
        <div className="text-sm font-bold mb-1.5 text-red-400">YOU</div>
        {row(p1, pick1, 'You', '#ef4444')}
      </div>
      <div>
        <div className="text-sm font-bold mb-1.5 text-sky-400">VS CPU</div>
        {row(p2, pick2, 'CPU', '#38bdf8')}
      </div>
      <div className="flex items-end justify-center gap-2 h-40 shrink-0">
        <img src={a.body} alt="" className="h-full object-contain" />
        <div className="font-display text-3xl font-extrabold self-center text-[#FFE14D]">VS</div>
        <img src={b.body} alt="" className="h-full object-contain -scale-x-100" />
      </div>
      <div className="text-center text-xs text-white/60">
        Finisher: <span className="text-white font-semibold">{a.finisher.name}</span>
      </div>
      <button
        onClick={() => onFight(p1, p2)}
        className="mt-auto w-full py-4 rounded-2xl bg-red-600 active:bg-red-700 font-display text-3xl font-extrabold tracking-widest shadow-[0_6px_0_#7f1d1d] active:translate-y-1 active:shadow-none"
      >
        FIGHT!
      </button>
    </div>
  );
}

export default function FightMode({ onExit }: { onExit?: () => void }) {
  const [screen, setScreen] = useState<Screen>('select');
  const [ids, setIds] = useState<[string, string]>([ROSTER[0].id, ROSTER[3].id]);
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
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  const p1 = fighterById(ids[0]);
  const p2 = fighterById(ids[1]);

  const start = (a: string, b: string) => {
    setIds([a, b]);
    setFight(newFight());
    setLastMove(null);
    setFinisher(null);
    setWinner(null);
    setActions({ left: 'idle', right: 'idle' });
    setLabels({});
    setDamage({});
    setImpactWord(null);
    setCall(`${fighterById(a).name} vs ${fighterById(b).name}. Ding ding!`);
    setScreen('fight');
    setBusy(false);
    playRingBell();
  };

  const runFinisher = async (attacker: Side) => {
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
    await sleep(1300);
    let key = 1;
    for (const beat of att.finisher.beats) {
      if (!alive.current) return;
      const fill = (t: string) => t.replace(/\{A\}/g, att.name).replace(/\{V\}/g, vic.name);
      setCaption(fill(beat.caption));
      setFinisher({
        attacker,
        a: beat.a,
        v: beat.v,
        fx: beat.fx ?? [],
        bubble: beat.bubble ? { side: beat.bubble.who === 'A' ? attacker : victim, text: fill(beat.bubble.text) } : undefined,
        beatKey: key++,
      });
      if (beat.fx?.includes('impact') || beat.fx?.includes('shake')) playClayImpact(true);
      await sleep(beat.ms);
    }
    playKoHorn();
    setWinner(attacker);
    setScreen('ko');
    setBusy(false);
  };

  const play = async (m1: Move) => {
    if (busy || screen !== 'fight') return;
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
    setImpactWord(hit ? IMPACT_WORDS[Math.floor(Math.random() * IMPACT_WORDS.length)] : null);
    if (hit) playClayImpact(Math.max(r.dmgToP1, r.dmgToP2) >= 14);
    else if (m1 === 'taunt' || m2 === 'taunt') playTauntChime();
    setCall(r.call);
    setFight(r.state);
    setLastMove(m1);
    await sleep(900);
    if (!alive.current) return;
    setLabels({});
    setImpactWord(null);
    if (r.state.finisher === 'p2') {
      setCall(`${p2.name} smells blood...`);
      await sleep(700);
      return runFinisher('right');
    }
    if (r.state.finisher === 'p1') setCall(r.state.p2.hp <= 0 ? `${p2.name} is seeing stars. FINISH 'EM!` : `Meter's full and ${p2.name} is wobbly. Finish 'em or keep swinging!`);
    setBusy(false);
  };

  const canFinish = screen === 'fight' && fight.finisher === 'p1';
  const mustFinish = canFinish && fight.p2.hp <= 0;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0d12] text-white select-none" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {screen === 'select' ? (
        <>
          {onExit && (
            <button onClick={onExit} className="absolute top-2 right-3 text-xs text-white/50 underline z-10" style={{ marginTop: 'env(safe-area-inset-top)' }}>
              Studio
            </button>
          )}
          <SelectScreen onFight={start} />
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 px-3 py-2">
            <Hud fighter={p1} hp={fight.p1.hp} meter={fight.p1.meter} side="left" label="YOU" />
            <div className="font-display text-xl text-white/60 shrink-0">VS</div>
            <Hud fighter={p2} hp={fight.p2.hp} meter={fight.p2.meter} side="right" label="CPU" />
          </div>

          <div className="relative flex-1 min-h-0">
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
            {(screen === 'finisher' || screen === 'ko') && finisher && (
              <motion.div
                key="finisher-title"
                className="absolute top-[20%] inset-x-3 text-center pointer-events-none z-30"
                initial={{ scale: 0.3, opacity: 0 }}
                animate={screen === 'ko' ? { scale: 1, opacity: 1 } : { scale: [0.3, 1.1, 1, 1], opacity: [0, 1, 1, 0] }}
                transition={screen === 'ko' ? { duration: 0.4 } : { duration: 1.5, times: [0, 0.2, 0.8, 1] }}
              >
                <div className="font-display font-extrabold text-[#FFE14D] text-3xl leading-tight [text-shadow:0_3px_0_#7a1d00,0_0_18px_#000]">
                  {screen === 'ko' ? <span className="text-6xl">K.O.!</span> : (finisher.attacker === 'left' ? p1 : p2).finisher.name}
                </div>
              </motion.div>
            )}
          </div>

          <div className="px-3 pt-2 pb-3 bg-[#11141b] border-t border-white/10">
            <div className="min-h-[2.5rem] text-center text-sm text-white/85 mb-2 leading-snug">
              {screen === 'fight' ? call : caption}
            </div>

            {screen === 'fight' && (
              <>
                {canFinish && (
                  <motion.button
                    onClick={() => runFinisher('left')}
                    disabled={busy}
                    className="w-full mb-2 py-4 rounded-2xl font-display text-3xl font-extrabold tracking-widest text-black bg-[#FFE14D] shadow-[0_6px_0_#a16207]"
                    animate={{ scale: [1, 1.04, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  >
                    FINISH! <span className="text-base align-middle">({p1.finisher.name})</span>
                  </motion.button>
                )}
                {!mustFinish && (
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(MOVE_INFO) as Move[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => play(m)}
                        disabled={busy}
                        className="py-3 rounded-2xl bg-[#232838] border border-white/10 active:bg-[#323a52] disabled:opacity-40 flex items-center justify-center gap-2"
                      >
                        <span className="text-3xl">{MOVE_INFO[m].icon}</span>
                        <span className="text-left">
                          <span className="block font-display text-2xl font-extrabold leading-none tracking-wide">{MOVE_INFO[m].label}</span>
                          <span className="block text-[11px] text-white/55">{MOVE_INFO[m].hint}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {screen === 'ko' && winner && (
              <div className="flex flex-col gap-2">
                <div className="text-center font-display text-2xl font-extrabold">
                  {winner === 'left' ? 'YOU WIN!' : 'YOU GOT FINISHED!'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => start(ids[0], ids[1])} className="py-3 rounded-2xl bg-red-600 font-display text-xl font-extrabold">
                    Rematch
                  </button>
                  <button onClick={() => setScreen('select')} className="py-3 rounded-2xl bg-[#232838] font-display text-xl font-extrabold">
                    New fighters
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
