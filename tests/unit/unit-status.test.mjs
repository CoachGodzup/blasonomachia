import test from 'node:test';
import assert from 'node:assert/strict';
import { COMP, canAct, company, newGame, startRound, unitStatus } from '../../src/core/rules.ts';

const f = cre => ({ bg: 'oro', animal: null, nat: true, cre });

test('unitStatus names why a unit is blocked or looks different', () => {
  COMP.A = company('a', 'semplice', [f('leone')]);
  COMP.B = company('b', 'semplice', [f('leone')]);
  const S = newGame('classico');
  for (const c of S.map.cells.values()) c.wall = null;
  startRound(1);
  const u = S.units.find(x => x.side === 'A' && !x.tower && x.hp > 0),
    foe = S.units.find(x => x.side === 'B' && !x.tower && x.hp > 0);
  S.units = S.units.filter(x => x.tower || x === u || x === foe);
  S.mana.A = 0;
  S.mana.B = 0;
  Object.assign(u, {
    q: 4,
    r: 5,
    done: false,
    moved: 0,
    attacked: false,
    stunned: false,
    reload: false,
    idle: '',
    rooted: false
  });
  Object.assign(foe, { q: 4, r: 4 });

  assert.equal(unitStatus(u), null);
  u.stunned = true;
  assert.equal(unitStatus(u), 'stone');
  u.stunned = false;
  u.idle = 'pietra';
  assert.equal(unitStatus(u), 'stone');
  u.idle = '';
  u.reload = true;
  assert.equal(unitStatus(u), 'reload');
  u.reload = false;

  u.rooted = true;
  assert.equal(canAct(u), true, 'with an enemy next to it, it can still strike');
  assert.equal(unitStatus(u), 'rooted');
  Object.assign(foe, { q: 0, r: 0 });
  assert.equal(canAct(u), false);
  assert.equal(unitStatus(u), 'trapped');
  u.done = true;
  assert.equal(unitStatus(u), null);
});
