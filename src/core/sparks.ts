/* The sparks at work: what is left of them, and what they do to whoever is struck. */
import { T, fill } from '../i18n/index.ts';
import { S, label, on, root, then } from './game.ts';
import { SPARKS } from './tinctures.ts';
import type { Outcome, SparkEffect, Unit } from './types.ts';

const SPENT: SparkEffect = {};
export const sparkOf = (u: Unit): SparkEffect => (u.spark ? SPARKS[u.spark] : SPENT);
export const spend = (u: Unit): void => {
  u.spark = null;
};
/** The tower gives a spent spark back to whoever starts the round next to it. */
export function rekindle(u: Unit): void {
  u.spark = u.tid;
  on.log(u.side, fill(T.log.rekindled, { who: label(u) }));
}
/** Damage left once the spark of the struck unit and the angel's shield have taken their part. Certain death (`Infinity`)
    is all the health it has: the spark of Or holds that back too, the shield does not. */
export const softened = (u: Unit, damage: number): number =>
  Math.max(0, (damage === Infinity ? u.hp : damage - (u.aegis || 0)) - (sparkOf(u).para || 0));

const burnUnder = (att: Unit, def: Unit): void => {
  S.zones.push({ kind: 'rogo', side: att.side, cells: [[def.q, def.r]], until: S.round + sparkOf(att).brucia! });
  on.fx(def, 'rosso', 300);
  then(def.side, fill(T.log.catchesFire, { who: label(def) }));
};
/** After an attack: fire and roots, as worked out by `outcome`. Damage and push are already in the blow. */
export function kindle(att: Unit, def: Unit, o: Outcome): void {
  if (o.burn) burnUnder(att, def);
  if (o.root) root(def);
  if (o.spark) spend(att);
}
