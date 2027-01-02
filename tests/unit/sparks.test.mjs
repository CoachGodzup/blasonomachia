/* The sparks of the colours: they go off when they can do something, and come back next to the tower. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../../src/core/rules.ts';
import { bareBoard, field } from './field.mjs';

/** One unit each, away from the towers, on a board with no obstacles. */
function duel(mine, foe, { at = [5, 4], foeAt = [6, 4], spark = null, foeSpark = null } = {}) {
  const S = bareBoard(mine, foe);
  const u = g.alive('A')[0],
    e = g.alive('B')[0];
  S.units = S.units.filter(x => x.tower || x === u || x === e);
  Object.assign(u, { q: at[0], r: at[1], spark, hp: 60, maxHp: 60 });
  Object.assign(e, { q: foeAt[0], r: foeAt[1], spark: foeSpark, hp: 60, maxHp: 60 });
  return { S, u, e };
}

test('sable: 10 more damage, on the first attack only', () => {
  const { u, e } = duel('centauro', 'leone', { spark: 'nero' });
  assert.equal(g.attack(u, e).lost, 20);
  assert.equal(u.spark, null);
  assert.equal(g.outcome(u, e).lost, 10);
});

test('vert: the enemy cannot move', () => {
  const { u, e } = duel('centauro', 'leone', { spark: 'verde' });
  g.attack(u, e);
  assert.equal(e.rooted, true);
  assert.equal(g.reachable(e).size, 1);
});

test('gules: the hex of the enemy burns', () => {
  const { u, e } = duel('centauro', 'leone', { spark: 'rosso' });
  g.attack(u, e);
  assert.ok(g.burning(e));
  assert.ok(!g.burning(u));
});

test('azure: pushes from afar, and is kept against who cannot be moved', () => {
  const far = duel('centauro', 'leone', { spark: 'azzurro', at: [4, 4] });
  g.attack(far.u, far.e);
  assert.deepEqual([far.e.q, far.e.r], [7, 4]);
  assert.equal(far.u.spark, null);
  const giant = duel('centauro', 'gigante', { spark: 'azzurro', at: [4, 4] });
  g.attack(giant.u, giant.e);
  assert.deepEqual([giant.e.q, giant.e.r], [6, 4]);
  assert.equal(giant.u.spark, 'azzurro');
});

test('Or: 10 less from the first blow, the answer included', () => {
  const { u, e } = duel('centauro', 'leone', { foeSpark: 'oro' });
  assert.equal(g.attack(u, e).lost, 0);
  assert.equal(e.hp, 60);
  assert.equal(e.spark, null);
  const back = duel('leone', 'centauro', { spark: 'oro' });
  const o = g.attack(back.u, back.e);
  assert.deepEqual([o.answer, o.ret, back.u.hp, back.u.spark], [true, 0, 60, null]);
});

test('argent: heals once, at the start of a round, only if wounded', () => {
  const { u } = duel('leone', 'leone', { spark: 'argento', at: [3, 4] });
  g.startRound(2);
  assert.equal(u.spark, 'argento');
  u.hp = 20;
  g.startRound(3);
  assert.deepEqual([u.hp, u.spark], [40, null]);
  u.hp = 20;
  g.startRound(4);
  assert.equal(u.hp, 20);
});

test('under the dome a spark is not wasted', () => {
  const { S, u, e } = duel('centauro', 'leone', { spark: 'nero' });
  S.zones.push({ kind: 'cupola', side: 'B', cells: [[e.q, e.r]], until: 1 });
  g.attack(u, e);
  assert.equal(u.spark, 'nero');
  assert.equal(e.hp, 60);
});

test('the giant spends its spark with the earthquake', () => {
  const { u, e } = duel('gigante', 'leone', { spark: 'verde' });
  g.stomp(u);
  assert.equal(e.hp, 30, '20 of the quake and 10 of the spark');
  assert.equal(e.rooted, true);
  assert.equal(u.spark, null);
});

test('a spell takes nothing from the unit that is moving, the giant included', () => {
  const { S, u, e } = duel('gigante', 'leone');
  S.mana.A = 1;
  S.turn = 'A';
  g.select(u);
  assert.ok(g.cast('A', 'oro', { q: u.q, r: u.r }));
  g.endMove(u);
  assert.equal(e.hp, 40, 'the earthquake goes off all the same');
});

test('after a spell a move cannot be taken back: the board has changed', () => {
  const { S, u } = duel('leone', 'leone', { at: [3, 4] });
  S.mana.A = 1;
  S.turn = 'A';
  g.select(u);
  g.move(u, 4, 4, 1);
  g.cast('A', 'oro', { q: u.q, r: u.r });
  assert.equal(g.undo(u), false);
});

test('the preview of the earthquake knows whom the spark will strike', () => {
  const { u, e } = duel('gigante', 'leone', { spark: 'nero' });
  assert.deepEqual([g.quakeBlows(u)[0].o.lost, g.quakeBlows(u)[0].o.spark], [30, true]);
  e.hp = 20;
  assert.equal(g.quakeBlows(u)[0].o.spark, false, 'whoever falls to the earthquake does not get it');
});

test('a push always goes one hex away from the attacker, along the edges of the board too', () => {
  const all = Array.from({ length: 81 }, (_, i) => ({ q: i % 9, r: Math.floor(i / 9) })).filter(h =>
    g.inBoard(h.q, h.r)
  );
  for (const a of all)
    for (const b of all.filter(h => g.hexDist(a.q, a.r, h.q, h.r) > 0)) {
      const { x, y, z } = g.lastStep(a, b);
      assert.equal(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), 1, JSON.stringify([a, b]));
    }
});

test('under the dome the spark of Or is not spent either', () => {
  const { S, u, e } = duel('centauro', 'leone', { foeSpark: 'oro' });
  S.zones.push({ kind: 'cupola', side: 'B', cells: [[e.q, e.r]], until: 1 });
  g.attack(u, e);
  assert.deepEqual([e.hp, e.spark], [60, 'oro']);
});

test('the spark of Or holds back the Abyss at full strength, once', () => {
  const { S, e } = duel('leone', 'leone', { foeSpark: 'oro' });
  g.COMP.A = g.company('a', 'semplice', [{ ...field('leone'), bg: 'nero' }]);
  const abyss = () => {
    S.turn = 'A';
    S.mana.A = 3;
    assert.ok(g.cast('A', 'nero', { q: e.q, r: e.r }, 3));
  };
  assert.equal(g.softened(e, Infinity), 50, 'the preview says the same');
  abyss();
  assert.deepEqual([e.hp, e.spark, S.map.cells.get(g.key(e.q, e.r)).wall], [10, null, undefined]);
  abyss();
  assert.equal(e.hp, 0);
});

test('whoever dies of the spark of the earthquake is not rooted', () => {
  const { u, e } = duel('gigante', 'leone', { spark: 'verde' });
  e.hp = 30;
  g.endMove(u);
  assert.deepEqual([e.hp, !!e.rooted], [0, false]);
});

test('a unit shut in by its own trees before moving is let go, and does not lose the turn for the others', () => {
  const { S, u } = duel('leone', 'leone', { at: [3, 4], foeAt: [7, 4] });
  g.COMP.A = g.company('a', 'semplice', [{ ...field('leone'), bg: 'verde' }]);
  const mate = { ...u, id: 99, q: 1, r: 1 };
  S.units.push(mate);
  S.turn = 'A';
  S.mana.A = 3;
  g.select(u);
  const [free, ...shut] = g.neighbors(u.q, u.r);
  for (const [q, r] of shut) S.map.cells.get(g.key(q, r)).wall = 'roccia';
  assert.ok(g.cast('A', 'verde', { q: free[0], r: free[1] }, 1));
  assert.deepEqual([S.active, S.turn, u.done, g.canAct(mate)], [null, 'A', false, true]);
});

test('a spent spark comes back to whoever starts the round next to its own tower, and to nobody else', () => {
  for (const [at, spark] of [
    [[1, 4], 'nero'],
    [[3, 4], null]
  ]) {
    const { u } = duel('centauro', 'leone', { at, foeAt: [6, 0] });
    u.tid = 'nero';
    g.startRound(2);
    assert.equal(u.spark, spark, String(at));
  }
  const { u } = duel('centauro', 'leone', { at: [1, 4], foeAt: [6, 0] });
  g.startRound(2);
  assert.equal(u.spark, null, 'natural figures have none');
});

test('argent next to the tower heals every other round, not at each one', () => {
  const { u } = duel('centauro', 'leone', { at: [1, 4], foeAt: [6, 0], spark: 'argento' });
  Object.assign(u, { tid: 'argento', hp: 10, maxHp: 200 });
  const gains = [2, 3, 4].map(round => {
    const was = u.hp;
    g.startRound(round);
    return u.hp - was;
  });
  assert.deepEqual(gains, [30, 10, 30], 'the tower gives 10, the spark 20');
});
