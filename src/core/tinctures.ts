/* The heraldic tinctures: a coloured figure carries a spark, a small version of the spell of its colour. */
import { T, fill } from '../i18n/index.ts';
import type { ChiefSpec, SparkEffect, Tincture } from './types.ts';

export const TINTS: Tincture[] = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];
/** Every spark works by itself the first time it can do something, then is spent until the tower gives it back. */
export const SPARKS: Record<Tincture, SparkEffect> = {
  rosso: { brucia: 2 },
  nero: { danno: 10 },
  azzurro: { spinta: 1 },
  verde: { radica: true, danno: 10 },
  oro: { para: 10 },
  argento: { cura: 20 }
};
/** What a colour costs, the same for all: percent of the health. */
export const COLOUR_PRICE = { salute: 25 };

export const sparkText = (tint: Tincture): string => {
  const { brucia, danno, spinta, para, cura } = SPARKS[tint];
  return fill(T.sparks[tint], {
    value: brucia ?? danno ?? spinta ?? para ?? cura ?? 0,
    price: COLOUR_PRICE.salute
  });
};
/** Health of a creature once its colour is paid. */
export const healthOf = (base: number, tint: Tincture | null): number =>
  tint ? Math.round((base * (100 - COLOUR_PRICE.salute)) / 100) : base;
/** Steps of a creature with its chief: whoever walks makes at least one. The tower does not walk. */
export const stepsOf = (base: number, chief: Partial<ChiefSpec>): number =>
  base && Math.max(1, base + (chief.passi || 0));
