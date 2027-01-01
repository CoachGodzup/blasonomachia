/* The bombard: damage to the one it aims at, a push for everybody around. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../../src/core/rules.ts';
import { bareBoard } from './field.mjs';

/** A bombard of side A in (1, 4) and the foes where asked; the others are out of the game. */
function shot(foesAt, foe = 'leone') {
  const S = bareBoard('bombarda', foe),
    [gun, ...mates] = g.alive('A'),
    foes = g.alive('B');
  Object.assign(gun, { q: 1, r: 4 });
  for (const u of [...mates, ...foes.slice(foesAt.length)]) u.hp = 0;
  foesAt.forEach(([q, r], i) => Object.assign(foes[i], { q, r }));
  return { S, gun, foes: foes.slice(0, foesAt.length) };
}

test('the target takes the damage and stays, whoever is around is pushed away unhurt', () => {
  const { gun, foes } = shot([
      [4, 4],
      [5, 4],
      [7, 4]
    ]),
    [target, near, distant] = foes;
  const o = g.attack(gun, target);
  assert.deepEqual([target.q, target.r, target.hp], [4, 4, target.maxHp - 20]);
  assert.deepEqual([near.q, near.r, near.hp], [6, 4, near.maxHp]);
  assert.deepEqual([distant.q, distant.hp], [7, distant.maxHp]);
  assert.deepEqual(
    o.flung.map(f => f.foe),
    [near]
  );
});

test('a push into a rock hurts, one into the water kills, as the preview says', () => {
  for (const [wall, lost] of [
    ['roccia', 10],
    ['acqua', 60]
  ]) {
    const { S, gun, foes } = shot([
      [4, 4],
      [5, 4]
    ]);
    S.map.cells.get('6,4').wall = wall;
    assert.equal(g.outcome(gun, foes[0]).flung[0].o.lost, lost, wall);
    g.attack(gun, foes[0]);
    assert.equal(foes[1].hp, 60 - lost, wall);
  }
});

test('giants, recruits under cover and whoever is under a dome are not pushed', () => {
  const near = [
    [4, 4],
    [5, 4]
  ];
  const giants = shot(near, 'gigante');
  assert.deepEqual(g.scatter(giants.gun, giants.foes[0]), []);
  const { S, gun, foes } = shot(near);
  foes[1].novice = true;
  assert.deepEqual(g.scatter(gun, foes[0]), []);
  foes[1].novice = false;
  S.zones.push({ kind: 'cupola', side: 'B', cells: [[5, 4]], until: 9 });
  assert.deepEqual(g.scatter(gun, foes[0]), []);
});

test('with the cannon chief the blast comes first: who dies of it is not pushed, the others add up', () => {
  const { S, gun, foes } = shot([
    [4, 4],
    [5, 4],
    [4, 3]
  ]);
  const [target, crushed, killed] = foes;
  g.COMP.A.capo = 'cannone';
  S.map.cells.get('6,4').wall = 'roccia';
  crushed.hp = 20;
  killed.hp = 10;
  const o = g.outcome(gun, target);
  assert.deepEqual(
    o.flung.map(f => [f.foe, f.o.lost, f.o.kill]),
    [[crushed, 10, true]]
  );
  g.attack(gun, target);
  assert.deepEqual([crushed.hp, killed.hp, killed.q, killed.r], [0, 0, 4, 3]);
});

test('whoever bumps into another unit hurts both', () => {
  const { gun, foes } = shot([
    [4, 4],
    [3, 4]
  ]);
  gun.q = 1;
  const wall = g.alive('B')[2] ?? g.S.units.find(u => u.side === 'B' && u.hp <= 0);
  Object.assign(wall, { q: 2, r: 4, hp: 60 });
  g.attack(gun, foes[0]);
  assert.deepEqual([foes[1].q, foes[1].hp, wall.hp], [3, 50, 50]);
});

test('flyers stop on the shore, and are not counted as pushed', () => {
  const { S, gun, foes } = shot(
    [
      [4, 4],
      [5, 4]
    ],
    'grifone'
  );
  S.map.cells.get('6,4').wall = 'acqua';
  assert.deepEqual(g.outcome(gun, foes[0]).flung, []);
});

test('closer than 3 hexes it neither shoots nor answers', () => {
  for (const q of [2, 3, 4]) {
    const { gun, foes } = shot([[q, 4]]);
    assert.equal(g.targetsOf(gun).length, q - 1 >= 3 ? 1 : 0, `distance ${q - 1}`);
    if (q === 2) assert.equal(g.outcome(foes[0], gun).ret, 0);
  }
});

test('at an empty hex it chooses where to push, and friends fly too', () => {
  const { S, gun, foes } = shot([[5, 4]]),
    friend = S.units.find(u => u.side === 'A' && u !== gun && !u.tower);
  Object.assign(friend, { q: 3, r: 4, hp: 30 });
  assert.ok(g.aimsOf(gun).some(a => a.q === 4 && a.r === 4));
  assert.ok(!g.aimsOf(gun).some(a => a.q === 5 && a.r === 8), 'not where nobody would move');
  const flung = g.shootAt(gun, { q: 4, r: 4 });
  assert.equal(flung.length, 2);
  assert.deepEqual([foes[0].q, foes[0].hp, friend.q, friend.hp], [6, 60, 2, 30]);
  assert.deepEqual(g.aimsOf(gun), [], 'one shot for each move');
});

test('a rock in between stops the shot', () => {
  const { S, gun } = shot([[5, 4]]);
  S.map.cells.get('2,4').wall = 'roccia';
  assert.ok(!g.aimsOf(gun).some(a => a.q === 4 && a.r === 4));
});

test('a rock behind the target stops nobody, up close or from afar; one in between does', () => {
  for (const [cre, q] of [
    ['leone', 2],
    ['arciere', 4],
    ['bombarda', 4]
  ]) {
    const S = bareBoard(cre, 'leone'),
      [a] = g.alive('A'),
      [b] = g.alive('B');
    Object.assign(a, { q: 1, r: 4 });
    Object.assign(b, { q, r: 4 });
    S.map.cells.get(`${q + 1},4`).wall = 'roccia';
    assert.ok(g.canHit(a, b), cre);
    if (q === 2) continue;
    S.map.cells.get('3,4').wall = 'roccia';
    assert.ok(!g.canHit(a, b), cre);
  }
});

test('with the eagle chief a hex within its steps is for walking, not for shooting', () => {
  const { gun } = shot([[5, 4]]);
  gun.vel = 3;
  assert.ok(!g.aimsOf(gun).some(a => a.q === 4 && a.r === 4));
  gun.moved = 3;
  assert.ok(g.aimsOf(gun).some(a => a.q === 4 && a.r === 4));
});
