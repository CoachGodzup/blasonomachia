/* Walls that can be knocked down: they have health, everybody can strike them, and where they fall the way is open. */
import { T, fill } from '../i18n/index.ts';
import { blowTo, isFar, spendBlow } from './blow.ts';
import { C, S, canHit, label, on, then } from './game.ts';
import { key, neighbors } from './hex.ts';
import type { MapCell, Side, Unit } from './types.ts';

export const rampartAt = (q: number, r: number): MapCell | null => {
  const c = S.map.cells.get(key(q, r));
  return c?.hp ? c : null;
};
export const rampartsNear = (q: number, r: number): MapCell[] =>
  neighbors(q, r).flatMap(([a, b]) => rampartAt(a, b) ?? []);
/** Walls the unit can strike from where it stands. The giant does not strike: its earthquake shakes them. */
export const rampartsOf = (u: Unit): MapCell[] =>
  u.attacked || C(u).terremoto ? [] : [...S.map.cells.values()].filter(c => c.hp && canHit(u, c));

/** `side` is whose line of the log this follows from. */
export function damageRampart(c: MapCell, n: number, side: Side, wait = 0): void {
  const loss = Math.min(n, c.hp || 0);
  if (!loss) return;
  c.hp! -= loss;
  on.float(c, `-${loss}`, 'dmg');
  on.fx(c, c.hp ? 'colpo' : 'ko', wait);
  if (c.hp) return then(side, fill(T.log.rampartHolds, { loss, left: c.hp }));
  Object.assign(c, { wall: null, decor: 'macerie', x: 0, y: 0 });
  then(side, T.log.rampartFalls);
}
/** A blow to a wall: no push, no answer, and the spark is kept for the enemies. */
export function batter(u: Unit, c: MapCell): void {
  const far = isFar(u, c),
    damage = blowTo(u, c);
  spendBlow(u);
  on.clash(u, c, far);
  on.log(u.side, fill(T.log.batters, { who: label(u) }));
  damageRampart(c, damage, u.side, far ? 260 : 120);
}
