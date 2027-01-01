/* The result of a blow, before anything has happened. */
import { URTO } from './game.ts';
import type { Outcome, Shove, Unit } from './types.ts';

export const blankOutcome = (dmg: number, far: boolean): Outcome => ({
  dmg,
  far,
  land: null,
  crash: null,
  rock: false,
  edge: false,
  fall: false,
  drown: false,
  pit: false,
  bump: URTO,
  kill: false,
  answer: false,
  ret: 0,
  heal: 0,
  stun: false,
  mute: false,
  ward: false,
  lost: 0,
  near: [],
  blast: 0,
  flung: [],
  burn: false,
  root: false,
  spark: false
});
/** What a blow costs to whoever would be left with `hp`, once it has been pushed as in `o`. */
export const fate = (o: Shove, def: Unit, hp: number) => {
  const gone = o.drown || o.fall;
  return { lost: gone ? def.hp : Math.min(def.hp, def.hp - hp), kill: gone || hp <= 0 };
};
