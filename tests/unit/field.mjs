/* A bare board for the tests: two shields of a single creature, no obstacles and no sites. */
import * as g from '../../src/core/rules.ts';

export const field = cre => ({ bg: 'oro', animal: null, nat: true, cre });
export function bareBoard(mine, foe) {
  g.COMP.A = g.company('a', 'semplice', [field(mine)]);
  g.COMP.B = g.company('b', 'semplice', [field(foe)]);
  const S = g.newGame('classico');
  for (const c of S.map.cells.values()) {
    delete c.wall;
    delete c.site;
    c.rock = 0;
  }
  g.startRound(1);
  return S;
}
