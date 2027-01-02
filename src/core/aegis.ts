/* The angel's shield: the friends it covers take less from the next blow. */
import { T, fill } from '../i18n/index.ts';
import { C, alive, label, on } from './game.ts';
import { hexDist } from './hex.ts';
import type { Unit } from './types.ts';

/** Friends the unit would shield by ending its move where it stands. A shield does not add up with another. */
export const shieldable = (u: Unit): Unit[] =>
  C(u).protegge && u.hp > 0 ? alive(u.side).filter(a => a !== u && !a.aegis && hexDist(a.q, a.r, u.q, u.r) === 1) : [];
export function shieldFriends(u: Unit): void {
  const friends = shieldable(u);
  if (!friends.length) return;
  on.log(u.side, fill(T.log.shields, { who: label(u) }));
  for (const a of friends) {
    a.aegis = C(u).protegge;
    on.fx(a, 'scudo');
  }
}
