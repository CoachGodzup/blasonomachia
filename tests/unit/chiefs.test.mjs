/* The chiefs: what they give to the army, and the ones found in old shields. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../../src/core/rules.ts';
import { chiefFrom } from '../../src/shared/guards.ts';

const field = cre => ({ bg: 'oro', animal: null, nat: true, cre });
/** Two units side by side in the middle of an empty board, the first with a chief. */
function pair(cre, foe, capo) {
  g.COMP.A = g.company('a', 'semplice', [field(cre)], capo);
  g.COMP.B = g.company('b', 'semplice', [field(foe)]);
  const S = g.newGame('classico');
  for (const c of S.map.cells.values()) c.wall = null;
  const [a, b] = [g.alive('A')[0], g.alive('B')[0]];
  S.units = S.units.filter(u => u.tower || u === a || u === b);
  Object.assign(a, { q: 3, r: 4 });
  Object.assign(b, { q: 4, r: 4 });
  return { a, b };
}
const pushOf = (cre, foe, capo) => {
  const { a, b } = pair(cre, foe, capo),
    { land } = g.outcome(a, b);
  return land ? g.hexDist(b.q, b.r, land.q, land.r) : 0;
};

test('the ram chief adds one hex to every close hit, whoever strikes', () => {
  for (const cre of g.ROSTER) assert.equal(pushOf(cre, 'leone', 'spinta'), pushOf(cre, 'leone', null) + 1, cre);
});

test('the ram chief moves the giant too', () => {
  assert.equal(pushOf('leone', 'gigante', 'spinta'), 1);
  assert.equal(pushOf('cinghiale', 'gigante', null), 0);
});

test('the eagle chief gives the same steps to every creature', () => {
  for (const cre of g.ROSTER) assert.equal(pair(cre, 'leone', 'aquila').a.vel, g.CREATURES[cre].vel + 2, cre);
});

test('the moon chief gives back half of the damage dealt, near and far, after the answer', () => {
  const near = pair('leone', 'cinghiale', 'luna'); // 30 damage, answer 20
  g.attack(near.a, near.b);
  assert.equal(near.a.hp, near.a.maxHp - 20 + 15, 'the answer is healed too');
  const far = pair('arciere', 'cinghiale', 'luna');
  far.b.q = 6;
  far.a.hp = 10;
  g.attack(far.a, far.b);
  assert.equal(far.a.hp, 20);
});

test('the moon chief counts only the health really lost, and never goes over the full health', () => {
  const weak = pair('leone', 'cinghiale', 'luna');
  weak.a.hp = 10;
  weak.b.hp = 10;
  g.attack(weak.a, weak.b);
  assert.equal(weak.a.hp, 15);
  const full = pair('arciere', 'cinghiale', 'luna');
  full.b.q = 6;
  assert.equal(g.outcome(full.a, full.b).heal, 0);
});

test('the moon chief does not save who falls to the answer', () => {
  const { a, b } = pair('leone', 'cinghiale', 'luna');
  a.hp = 10;
  g.attack(a, b);
  assert.equal(a.hp, 0);
});

test('old shields: renamed chiefs are found, removed ones are gone', () => {
  assert.equal(chiefFrom('spada'), 'spada');
  assert.equal(chiefFrom('gigante'), 'spinta');
  assert.equal(chiefFrom('lupo'), 'luna');
  for (const v of ['corona', 'leone', 'cinghiale', 'viverna', 'toString', null, undefined, 3])
    assert.equal(chiefFrom(v), null);
});
