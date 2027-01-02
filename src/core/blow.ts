/* A blow, whatever it lands on: how strong it is and what it leaves of the move. */
import { C, closeHit, siteAt } from './game.ts';
import type { Hex, Unit } from './types.ts';
import { hexDist } from './hex.ts';

export const isFar = (u: Unit, at: Hex) => hexDist(u.q, u.r, at.q, at.r) > 1;
/** Damage of a blow, before its spark and whatever the target has to soften it. */
export function blowTo(u: Unit, at: Hex): number {
  const { assalto = 0 } = C(u);
  return isFar(u, at) ? u.danno + (siteAt(u.q, u.r)?.mira || 0) : closeHit(u) + u.lama + (u.moved >= 2 ? assalto : 0);
}
/** Whoever strikes and flies off keeps only a few steps; whoever reloads loses the next move. */
export function spendBlow(u: Unit): void {
  const { fugge, ricarica } = C(u);
  u.attacked = true;
  if (fugge) u.moved = Math.min(u.moved, u.vel - fugge);
  if (ricarica) u.reload = true;
}
