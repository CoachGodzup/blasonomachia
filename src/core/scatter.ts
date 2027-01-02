/* The bombard's shot: it aims at a hex, hurts the enemy there and throws back everybody around, friends too. */
import { T, fill, plural } from '../i18n/index.ts';
import {
  C,
  S,
  alive,
  checkOver,
  flightOf,
  inReach,
  inSight,
  label,
  on,
  reachable,
  settle,
  shove,
  then,
  unitAt,
  warded
} from './game.ts';
import { hexDist, hexLabel, key, lastStep } from './hex.ts';
import { softened } from './sparks.ts';
import type { Flung, Hex, Unit } from './types.ts';

/** Who is thrown back by a shot that lands on `at`, and where: away from it, unhurt unless they collide or fall.
    `before` is the damage the same shot has already done to them: whoever it kills is not thrown back. */
export function scatter(att: Unit, at: Hex, before: (e: Unit) => number = () => 0): Flung[] {
  const { sparpaglia } = C(att);
  if (!sparpaglia) return [];
  return [...alive('A'), ...alive('B')]
    .filter(e => e !== att && !e.novice && !C(e).fermo && !warded(e) && hexDist(e.q, e.r, at.q, at.r) === 1)
    .flatMap(foe => {
      const taken = softened(foe, before(foe)),
        left = foe.hp - taken,
        o = shove(foe, lastStep(at, foe), sparpaglia),
        collides = o.rock || !!o.crash;
      if (left <= 0 || !(o.land || collides)) return []; // chi vola resta fermo sulla riva
      const bump = collides ? softened(foe, before(foe) + o.bump) - taken : 0,
        lost = o.fall || o.drown ? left : Math.min(left, bump);
      return [{ foe, o: { ...o, lost, kill: lost === left } }];
    });
}
export function fling(att: Unit, flung: Flung[]): void {
  const standing = flung.filter(({ foe }) => foe.hp > 0);
  if (standing.length) then(att.side, plural(T.log.scatters, standing.length, { who: label(standing[0].foe) }));
  for (const { foe, o } of standing) settle(foe, o, flightOf(att) + 40);
}

/** Every hex a bombard reaches from where it stands, whether or not the shot would do anything there. */
export const coverOf = (u: Unit): Hex[] =>
  u.attacked || !C(u).sparpaglia
    ? []
    : [...S.map.cells.values()].filter(
        c => inReach(u, hexDist(u.q, u.r, c.q, c.r)) && inSight(u.q, u.r, c.q, c.r) && unitAt(c.q, c.r)?.side !== u.side
      );
/** The empty hexes a bombard can aim at: only where the shot would throw somebody back, and where it cannot walk. */
export function aimsOf(u: Unit): Hex[] {
  const cover = coverOf(u);
  if (!cover.length) return [];
  const steps = reachable(u);
  return cover.filter(c => !steps.has(key(c.q, c.r)) && !unitAt(c.q, c.r) && scatter(u, c).length > 0);
}
/** A shot at an empty hex. At an enemy it is an attack like the others. */
export function shootAt(att: Unit, at: Hex): Flung[] {
  const flung = scatter(att, at);
  att.attacked = true;
  on.clash(att, at, true);
  on.log(att.side, fill(T.log.shoots, { who: label(att), target: `<b>${hexLabel(at.q, at.r)}</b>` }));
  fling(att, flung);
  checkOver();
  return flung;
}
