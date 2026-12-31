/* The sparks at work: what is left of them, and what they do to whoever is struck. */
import { T, fill } from '../i18n/index.ts';
import { C, S, hurt, label, on, root, settle, shove, then, warded } from './game.ts';
import { lastStep } from './hex.ts';
import { SPARKS } from './tinctures.ts';
import type { Outcome, SparkEffect, Unit } from './types.ts';

const SPENT: SparkEffect = {};
export const sparkOf = (u: Unit): SparkEffect => (u.spark ? SPARKS[u.spark] : SPENT);
export const spend = (u: Unit): void => {
  u.spark = null;
};
/** Damage left once the spark of the struck unit has taken its part. Certain death (`Infinity`) is all the health it has:
    the spark of Or holds that back too. */
export const softened = (u: Unit, damage: number): number =>
  Math.max(0, (damage === Infinity ? u.hp : damage) - (sparkOf(u).para || 0));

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
/** The earthquake never attacks: its spark goes to the healthiest of the shaken, once they have lost `loss`. */
export function quakeSparkTarget(shaken: Unit[], loss = 0): Unit | undefined {
  const left = (e: Unit) => e.hp - softened(e, loss);
  return shaken.filter(e => left(e) > 0 && !e.tower && !warded(e)).sort((a, b) => left(b) - left(a))[0];
}
export function kindleQuake(giant: Unit, shaken: Unit[]): void {
  const { danno, spinta, radica, brucia } = sparkOf(giant),
    foe = quakeSparkTarget(shaken);
  if (!foe || !(danno || radica || brucia || (spinta && !C(foe).fermo))) return;
  if (danno) hurt(foe, danno, 300);
  if (spinta) settle(foe, shove(foe, lastStep(giant, foe), spinta));
  if (radica && foe.hp > 0) root(foe);
  if (brucia) burnUnder(giant, foe);
  spend(giant);
}
