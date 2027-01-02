/* A battle between two units alone, on the map one needs. */
import { g, random, squad } from '../../tools/balance.mjs';

/** A seed that draws a map of this type. */
export function seedOf(type) {
  for (let k = 0; k < 1000; k++) if (g.makeMap(type + k).type === type) return type + k;
  throw new Error(`no seed draws the map ${type}`);
}
/** One unit of each side taken to the given hexes, in natural colours and without a chief; the towers stay. */
export function duelOn(type, mine, [q, r], other, [oq, or]) {
  const company = cre => {
    const c = squad(random(1), 'semplice', cre);
    c.fields.forEach(f => Object.assign(f, { nat: true, animal: null }));
    return { ...c, capo: null };
  };
  g.COMP.A = company(mine);
  g.COMP.B = company(other);
  const S = g.newGame(seedOf(type));
  g.startRound(1);
  const [u, e] = ['A', 'B'].map(side => S.units.find(x => x.side === side && !x.tower));
  S.units = S.units.filter(x => x.tower || x === u || x === e);
  Object.assign(u, { q, r });
  Object.assign(e, { q: oq, r: or });
  return { S, u, e, at: (a, b) => S.map.cells.get(`${a},${b}`) };
}
