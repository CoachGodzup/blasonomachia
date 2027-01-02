/* The tricks of the maps drawn by hand: ice, cracks that turn to lava, trees that fall. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { g, newStats, play, random, squad } from '../../tools/balance.mjs';
import { duelOn, seedOf } from './duel.mjs';

const EAST = { x: 1, y: -1, z: 0 };
const themes = Object.keys(g.THEMES);

test('every drawing fills the board, and its middle row reads the same from both ends', () => {
  for (const [type, { rows }] of Object.entries(g.THEMES)) {
    assert.deepEqual(
      rows.map(row => row.length),
      [9, 8, 9, 8, 9],
      type
    );
    assert.equal(rows[4], [...rows[4]].reverse().join(''), type);
  }
});

test('the two halves of a drawn map have the same obstacles, trees included', () => {
  for (const type of themes) {
    const { cells } = g.makeMap(seedOf(type));
    for (const c of cells.values()) {
      const t = cells.get(g.twin(c.q, c.r).join());
      for (const k of ['wall', 'prop', 'hp', 'tree', 'ice', 'melts', 'site']) assert.equal(t[k], c[k], `${type} ${k}`);
    }
  }
});

test('on the ice a push of one step goes on to the first hex that is not ice', () => {
  const { e, at } = duelOn('crepacci', 'leone', [0, 0], 'leone', [1, 3]);
  for (const q of [2, 3]) assert.equal(at(q, 3).ice, true);
  assert.deepEqual(g.shove(e, EAST, 1).land, { q: 4, r: 3 });
  const eagle = duelOn('crepacci', 'leone', [0, 0], 'aquila', [1, 3]).e;
  assert.deepEqual(g.shove(eagle, EAST, 1).land, { q: 2, r: 3 }, 'flyers do not slide');
});

test('sliding on the ice ends against a unit, or in a crevasse that never closes', () => {
  const { S, u, e, at } = duelOn('crepacci', 'leone', [4, 3], 'leone', [1, 3]);
  const o = g.shove(e, EAST, 1);
  assert.equal(o.crash, u);
  assert.deepEqual(o.land, { q: 3, r: 3 });
  Object.assign(e, { q: 2, r: 4 });
  const pit = g.shove(e, { x: 1, y: 0, z: -1 }, 1); // across (2,3), into the crevasse
  assert.deepEqual([pit.drown, pit.pit, pit.land], [true, true, { q: 3, r: 2 }]);
  g.startRound(5);
  assert.equal(at(3, 2).wall, 'voragine');
  assert.equal(S.over, null);
});

test('on the ice any blow sends a ground unit sliding, even from those who never push', () => {
  const { u, e } = duelOn('crepacci', 'leone', [1, 3], 'cavallo', [2, 3]);
  assert.deepEqual(g.outcome(u, e).land, { q: 4, r: 3 });
  const bird = duelOn('crepacci', 'leone', [1, 3], 'aquila', [2, 3]);
  assert.equal(g.outcome(bird.u, bird.e).land, null, 'flyers do not slide');
  const giant = duelOn('crepacci', 'leone', [1, 3], 'gigante', [2, 3]);
  assert.equal(g.outcome(giant.u, giant.e).land, null, 'nor does the giant');
  const archer = duelOn('crepacci', 'arciere', [0, 3], 'cavallo', [2, 3]);
  assert.deepEqual(g.outcome(archer.u, archer.e).land, { q: 4, r: 3 }, 'shots count too');
  Object.assign(u, { q: 0, r: 2 });
  Object.assign(e, { q: 1, r: 2 });
  assert.equal(g.outcome(u, e).land, null, 'off the ice nothing changes');
});

test('walking on the ice is like walking on the ground', () => {
  const { u } = duelOn('crepacci', 'leone', [1, 3], 'leone', [8, 8]);
  assert.deepEqual(
    [2, 3, 4].map(q => g.reachable(u).get(`${q},3`)?.d),
    [1, 2, 3]
  );
});

test('the computer fears the ice next to a crevasse, but not because of a giant, which never attacks', () => {
  const fear = cre => {
    const { u } = duelOn('crepacci', 'leone', [2, 4], cre, [4, 4]);
    return g.danger(u, 2, 4) - g.danger(u, 1, 4);
  };
  assert.equal(fear('leone'), 30);
  assert.equal(fear('gigante'), 0);
});

test('the cracks turn to lava at their round: who stands there is out, flyers are not', () => {
  const { u, e, at } = duelOn('vulcano', 'leone', [6, 2], 'aquila', [3, 3]);
  g.startRound(g.ERUPTION - 1);
  assert.equal(at(6, 2).wall, null);
  assert.equal(g.doomed(u, u), true);
  assert.equal(g.doomed(e, e), false);
  const second = Object.assign({}, u);
  g.S.units.push(Object.assign(second, { id: 99, q: 1, r: 1 })); // the team goes on
  g.startRound(g.ERUPTION);
  assert.deepEqual([at(6, 2).tile, at(6, 2).wall], ['lava', 'acqua']);
  assert.equal(u.hp, 0);
  assert.ok(e.hp > 0);
});

test('after the eruption the two towers are still joined on foot', () => {
  const { S } = duelOn('vulcano', 'leone', [0, 0], 'leone', [8, 8]);
  g.startRound(g.ERUPTION);
  const free = [...S.map.cells.values()].filter(c => !c.wall),
    seen = new Set(['0,4']),
    queue = [[0, 4]];
  for (const at of queue)
    for (const n of g.neighbors(...at)) {
      const c = S.map.cells.get(n.join());
      if (!c || c.wall || seen.has(n.join())) continue;
      seen.add(n.join());
      queue.push(n);
    }
  assert.equal(seen.size, free.length);
});

test('the firs of the clearing fall to the earthquake', () => {
  const { u, at } = duelOn('radura', 'gigante', [2, 0], 'leone', [8, 8]);
  assert.equal(at(3, 0).wall, 'roccia');
  g.stomp(u);
  assert.ok(!at(3, 0).wall);
});

test('the computer plays every drawn map to the end', () => {
  const rnd = random(5),
    forms = Object.keys(g.FORMS);
  for (const type of themes) {
    const stats = newStats(),
      seed = seedOf(type);
    for (let k = 0; k < 6; k++) play(squad(rnd, rnd.of(forms)), squad(rnd, rnd.of(forms)), seed, stats);
    assert.ok(stats.tempo <= 1, `${type}: ${stats.tempo} out of 6 ran out of time`);
  }
});

test('the lava takes the trees grown on the cracks with it, and the earthquake cannot make it a floor', () => {
  const { u, at } = duelOn('vulcano', 'gigante', [5, 1], 'leone', [8, 8]);
  Object.assign(at(6, 2), { wall: 'roccia', prop: 'abete', tree: true });
  g.startRound(g.ERUPTION);
  g.stomp(Object.assign(u, { stomped: false }));
  assert.deepEqual([at(6, 2).tile, at(6, 2).wall], ['lava', 'acqua']);
});
