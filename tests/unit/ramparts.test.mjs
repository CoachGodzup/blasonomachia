/* The walls that can be knocked down: who strikes them, how they fall, and what the computer makes of them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { g, newStats, play, random, squad } from '../../tools/balance.mjs';

let seed = 0;
while (g.makeMap('vallo' + seed).type !== 'vallo') seed++;
const SEED = 'vallo' + seed;

/** A battle on the map with the walls, with one unit of each side taken to the given hexes. */
function battle(mine, [q, r], other = 'leone', [oq, or] = [7, 8]) {
  const rnd = random(1),
    company = cre => {
      const c = squad(rnd, 'semplice', cre);
      c.fields.forEach(f => Object.assign(f, { nat: true, animal: null }));
      return c;
    };
  g.COMP.A = company(mine);
  g.COMP.B = company(other);
  const S = g.newGame(SEED);
  g.startRound(1);
  const u = S.units.find(x => x.side === 'A' && !x.tower),
    e = S.units.find(x => x.side === 'B' && !x.tower);
  S.units = S.units.filter(x => x.tower || x === u || x === e);
  Object.assign(u, { q, r });
  Object.assign(e, { q: oq, r: or });
  return { S, u, e, wall: S.map.cells.get('3,3') };
}

test('the map has five walls on each side, all with their full health, and no watchtower', () => {
  const cells = [...g.makeMap(SEED).cells.values()],
    walls = cells.filter(c => c.hp);
  assert.equal(walls.length, 10);
  assert.ok(walls.every(c => c.hp === g.RAMPART_HP && c.wall === 'roccia'));
  assert.ok(cells.every(c => c.site !== 'vedetta'));
});

test('a blow takes health from a wall and uses up the attack', () => {
  const { u, wall } = battle('leone', [2, 3]),
    damage = g.blowTo(u, wall);
  assert.ok(g.rampartsOf(u).includes(wall));
  g.batter(u, wall);
  assert.equal(wall.hp, g.RAMPART_HP - damage);
  assert.equal(u.attacked, true);
  assert.deepEqual(g.rampartsOf(u), []);
});

test('a wall without health is no longer there: one can walk and stop where it stood', () => {
  const { u, wall } = battle('leone', [2, 3]);
  assert.equal(g.reachable(u).has('3,3'), false);
  g.damageRampart(wall, g.RAMPART_HP, 'A');
  assert.deepEqual([wall.hp, wall.wall], [0, null]);
  assert.equal(g.rampartAt(3, 3), null);
  assert.equal(g.reachable(u).has('3,3'), true);
});

test('shooters strike a wall from afar, but not through another wall', () => {
  const { u, wall, S } = battle('arciere', [1, 3]);
  const behind = S.map.cells.get('4,3');
  assert.ok(g.rampartsOf(u).includes(wall));
  assert.ok(!g.rampartsOf(u).includes(behind));
  g.damageRampart(wall, g.RAMPART_HP, 'A');
  assert.ok(g.rampartsOf(u).includes(behind));
});

test('a crash hurts both the unit and the wall, and the log says it was a wall', () => {
  const { u, wall } = battle('leone', [2, 3]),
    lines = [];
  g.on.log = (_, line) => lines.push(line);
  const o = g.shove(u, { x: 1, y: -1, z: 0 }, 1),
    { hp } = u;
  assert.equal(o.rampart, wall);
  g.settle(u, o);
  g.on.log = () => {};
  assert.deepEqual([u.hp, wall.hp], [hp - g.URTO, g.RAMPART_HP - g.URTO]);
  assert.ok(!lines.join().includes('rock'), lines.join('\n'));
});

test('the giant does not strike the walls: its earthquake shakes those around it', () => {
  const { u, wall } = battle('gigante', [2, 3]);
  assert.deepEqual(g.rampartsOf(u), []);
  g.stomp(u);
  assert.equal(wall.hp, g.RAMPART_HP - g.quake(u));
  assert.equal(u.stomped, true);
});

test('the computer knocks the walls down when they are in the way, and the games come to an end', () => {
  const rnd = random(5),
    stats = newStats(),
    forms = Object.keys(g.FORMS);
  let struck = 0;
  g.on.clash = (_, target) => (struck += target.hp !== undefined && !('side' in target) ? 1 : 0);
  let games = 0;
  for (let k = seed; games < 20; k++) {
    if (g.makeMap('vallo' + k).type !== 'vallo') continue;
    play(squad(rnd, rnd.of(forms)), squad(rnd, rnd.of(forms)), 'vallo' + k, stats);
    games++;
  }
  g.on.clash = () => {};
  assert.ok(struck > 0, 'no wall was ever struck');
  assert.ok(stats.tempo <= 2, `${stats.tempo} out of 20 ran out of time`);
});
