import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cpuMove, exchange, FINISH_HP, MOVES, newFight, resolveTurn } from './engine';

test('the cycle: punch beats kick, kick beats block, block beats punch', () => {
  assert.deepEqual(exchange('punch', 'kick'), [0, 8]);
  assert.deepEqual(exchange('kick', 'block'), [0, 14]);
  assert.deepEqual(exchange('block', 'punch'), [0, 5]);
});

test('exchange is symmetric', () => {
  for (const a of MOVES) for (const b of MOVES) {
    const [x, y] = exchange(a, b);
    assert.deepEqual(exchange(b, a), [y, x], `${a} vs ${b}`);
  }
});

test('taunting fills the meter but takes extra damage', () => {
  const r = resolveTurn(newFight(), 'taunt', 'kick');
  assert.equal(r.state.p1.hp, 100 - 21);
  assert.ok(r.state.p1.meter >= 40);
});

test('knocking the opponent to 0 HP grants the finisher', () => {
  const s = newFight();
  s.p2.hp = 5;
  const r = resolveTurn(s, 'kick', 'block');
  assert.equal(r.state.p2.hp, 0);
  assert.equal(r.state.finisher, 'p1');
});

test('full meter against a weak opponent grants an early finisher', () => {
  const s = newFight();
  s.p1.meter = 100;
  s.p2.hp = FINISH_HP + 5;
  const r = resolveTurn(s, 'punch', 'taunt'); // 12 dmg -> below threshold
  assert.equal(r.state.finisher, 'p1');
});

test('a double KO leaves both on 1 HP instead of nobody winning', () => {
  const s = newFight();
  s.p1.hp = 8;
  s.p2.hp = 8;
  const r = resolveTurn(s, 'punch', 'punch');
  assert.equal(r.state.p1.hp, 1);
  assert.equal(r.state.p2.hp, 1);
  assert.equal(r.state.finisher, null);
});

test('every move resolution has an announcer call', () => {
  for (const a of MOVES) for (const b of MOVES) assert.ok(resolveTurn(newFight(), a, b).call, `${a} vs ${b}`);
});

test('CPU vs CPU fights always end in a finisher', () => {
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let game = 0; game < 200; game++) {
    let s = newFight();
    let last1 = null, last2 = null;
    while (!s.finisher) {
      assert.ok(s.turn < 200, 'fight never ended');
      const m1 = cpuMove({ ...s, p1: s.p2, p2: s.p1 }, last2, rand);
      const m2 = cpuMove(s, last1, rand);
      s = resolveTurn(s, m1, m2).state;
      last1 = m1; last2 = m2;
    }
  }
});
