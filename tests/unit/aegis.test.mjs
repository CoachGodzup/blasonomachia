/* The angel's shield, the lion's roar after a blow, and the blows that depend on how or whom they strike. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../../src/core/rules.ts';
import { bareBoard } from './field.mjs';

/** One unit for each side, where asked; everybody else is out of the way in the corners. */
function face(mine, at, foe, foeAt) {
  const S = bareBoard(mine, foe),
    [a, mate, ...others] = g.alive('A'),
    [b, ...foes] = g.alive('B');
  for (const u of [...others, ...foes]) u.hp = 0;
  Object.assign(a, { q: at[0], r: at[1] });
  Object.assign(mate, { q: 0, r: 8 });
  Object.assign(b, { q: foeAt[0], r: foeAt[1] });
  return { S, a, mate, b };
}
const act = u => {
  g.select(u);
  g.endMove(u);
};

test('the angel shields every friend next to it, never itself, and two shields do not add up', () => {
  const { a, mate } = face('angelo', [4, 4], 'leone', [8, 0]);
  Object.assign(mate, { q: 5, r: 4 });
  act(a);
  assert.equal(mate.aegis, 10);
  assert.ok(!a.aegis);
  assert.deepEqual(g.shieldable(a), [], 'already shielded');
});

test('the shield takes 10 from one blow only, as the preview says', () => {
  const { a, b } = face('leone', [4, 4], 'grifone', [5, 4]);
  a.aegis = 10;
  const o = g.outcome(b, a),
    before = a.hp;
  assert.equal(o.lost, 10);
  g.attack(b, a);
  assert.equal(a.hp, before - 10);
  g.hurt(a, 20);
  assert.equal(a.hp, before - 30);
});

test('the shield and the spark of Or both work on the same blow; certain death only fears the spark', () => {
  const { a } = face('leone', [4, 4], 'leone', [8, 0]);
  Object.assign(a, { aegis: 10, spark: 'oro' });
  assert.equal(g.softened(a, 30), 10);
  assert.equal(g.softened(a, 10), 0);
  assert.equal(g.softened(a, Infinity), a.hp - 10);
  a.spark = null;
  assert.equal(g.softened(a, Infinity), a.hp);
});

test('the lion roars after a blow too, but only if it has moved', () => {
  for (const moved of [0, 1]) {
    const { a, b } = face('leone', [4, 4], 'cinghiale', [5, 4]);
    g.select(a);
    a.moved = moved;
    g.attack(a, b);
    g.endMove(a);
    assert.equal(!!b.rooted, moved > 0, `moved ${moved}`);
  }
});

test('whoever is pushed away, killed, or strikes the lion down is not pinned by the roar', () => {
  const { a, b } = face('leone', [4, 4], 'cinghiale', [5, 4]);
  a.moved = 1;
  const o = g.outcome(a, b);
  assert.deepEqual(g.roarAfter(a, b, o), [b]);
  assert.deepEqual(g.roarAfter(a, b, { ...o, land: { q: 6, r: 4 } }), []);
  assert.deepEqual(g.roarAfter(a, b, { ...o, kill: true }), []);
  a.hp = 20;
  assert.deepEqual(g.roarAfter(a, b, o), [], 'the answer takes the lion out of the game');
});

test('the horse hits harder when charging, the eagle when it dives on a tower', () => {
  const horse = face('cavallo', [4, 4], 'leone', [5, 4]);
  assert.equal(g.outcome(horse.a, horse.b).dmg, 20);
  horse.a.moved = 2;
  assert.equal(g.outcome(horse.a, horse.b).dmg, 30);
  const eagle = face('aquila', [4, 4], 'leone', [5, 4]);
  assert.equal(g.outcome(eagle.a, eagle.b).dmg, 20);
  const tower = g.towerOf('B');
  Object.assign(eagle.a, { q: tower.q - 1, r: tower.r });
  assert.equal(g.outcome(eagle.a, tower).dmg, 30);
});
