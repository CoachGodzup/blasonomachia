/* The giant's earthquake: whom it strikes, where it pushes them, and when it ends the move. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../../src/core/rules.ts';
import { bareBoard } from './field.mjs';

/** A giant in the middle of a bare board, and enemies where they are needed. */
function shaking(foesAt, { at = [4, 4], foe = 'leone', spark = null } = {}) {
  const S = bareBoard('gigante', foe);
  const giant = g.alive('A')[0],
    foes = g.alive('B').slice(0, foesAt.length);
  S.units = S.units.filter(x => x.tower || x === giant || foes.includes(x));
  Object.assign(giant, { q: at[0], r: at[1], spark });
  foes.forEach((e, i) => Object.assign(e, { q: foesAt[i][0], r: foesAt[i][1], hp: 60, maxHp: 60 }));
  S.turn = 'A';
  g.select(giant);
  return { S, giant, foes };
}
const plant = (S, q, r) =>
  Object.assign(S.map.cells.get(g.key(q, r)), { wall: 'roccia', prop: 'abete', rock: 1, tree: true });

test('all six around the giant lose 20 and move one hex away', () => {
  const { giant, foes } = shaking(g.neighbors(4, 4));
  g.endMove(giant);
  for (const e of foes) assert.deepEqual([g.hexDist(4, 4, e.q, e.r), e.hp], [2, 40]);
});

test('giants and towers are shaken but not moved', () => {
  const { giant, foes } = shaking([[5, 4]], { foe: 'gigante' });
  g.endMove(giant);
  assert.deepEqual([foes[0].q, foes[0].hp], [5, 40]);
  const near = shaking([], { at: [6, 4] }),
    tower = g.towerOf('B');
  tower.novice = false;
  g.move(near.giant, 7, 4, 1);
  assert.deepEqual([tower.q, tower.hp], [8, 70]);
});

test('a push against a rock or a unit costs 10 more, into the water it is fatal', () => {
  const rock = shaking([[5, 4]]);
  rock.S.map.cells.get('6,4').wall = 'roccia';
  g.endMove(rock.giant);
  assert.deepEqual([rock.foes[0].q, rock.foes[0].hp], [5, 30]);
  const crowd = shaking([
    [5, 4],
    [6, 4]
  ]);
  g.endMove(crowd.giant);
  assert.deepEqual(
    crowd.foes.map(e => [e.q, e.hp]),
    [
      [5, 30],
      [6, 50]
    ]
  );
  const shore = shaking([[5, 4]]);
  shore.S.map.cells.get('6,4').wall = 'acqua';
  g.endMove(shore.giant);
  assert.equal(shore.foes[0].hp, 0);
});

test('the earthquake ends the move, like a blow: no more steps without it', () => {
  const { giant } = shaking([[6, 4]]);
  g.move(giant, 5, 4, 1);
  assert.equal(giant.stomped, true);
  assert.equal(g.reachable(giant).size, 1);
  assert.equal(g.canAct(giant), false);
});

test('a tree alone does not use up the earthquake, but the move cannot be taken back', () => {
  const { S, giant, foes } = shaking([[5, 4]], { at: [2, 4] });
  plant(S, 3, 3);
  g.move(giant, 3, 4, 1);
  assert.equal(S.map.cells.get('3,3').wall, undefined);
  assert.equal(g.canUndo(giant), false);
  g.move(giant, 4, 4, 1);
  assert.equal(foes[0].hp, 40, 'the second step shakes the enemy');
});

test('under the dome nobody is shaken nor pushed', () => {
  const { S, giant, foes } = shaking([[5, 4]]);
  S.zones.push({ kind: 'cupola', side: 'B', cells: [[5, 4]], until: 1 });
  g.endMove(giant);
  assert.deepEqual([foes[0].q, foes[0].hp], [5, 60]);
});

test('the preview says exactly what happens, spark included', () => {
  for (const spark of [null, ...g.TINTS]) {
    const { S, giant, foes } = shaking(
      [
        [5, 4],
        [3, 4]
      ],
      { spark }
    );
    S.map.cells.get('2,4').wall = 'roccia';
    S.zones.push({ kind: 'cupola', side: 'B', cells: [[6, 4]], until: 1 }); // dove finisce uno dei due
    const said = g.quakeBlows(giant).map(({ foe, o }) => [foe.hp - o.lost, o.land?.q ?? foe.q]);
    g.endMove(giant);
    assert.deepEqual(
      foes.map(e => [e.hp, e.q]),
      said,
      String(spark)
    );
  }
});
