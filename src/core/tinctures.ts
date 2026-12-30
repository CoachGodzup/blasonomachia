/* The heraldic tinctures: what the colour of a figure does. */
import { T, fill, plural } from '../i18n/index.ts';
import type { ChiefSpec, Tincture, TinctureEffect } from './types.ts';

export const TINTS: Tincture[] = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];
/* Colori della figura: vantaggio e, quasi sempre, svantaggio, in punti interi; minimo MINIMO per salute e danno, 1 per i passi. Uguali per tutte le creature. */
export const TINT: Record<Tincture, TinctureEffect> = {
  rosso: { lama: 10, salute: -10 },
  verde: { salute: 20, danno: -10 },
  nero: { danno: 10, vel: -2 },
  oro: { salute: 10, vel: -1 },
  azzurro: { vel: 1 },
  argento: { cura: 10, vel: -1 }
};
const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
/* Breve apposta: i particolari (il rosso non vale in risposta, i minimi) stanno in DESIGN.md */
const tintText = (M: TinctureEffect): string => {
  const p: string[] = [],
    danni = (M.danno || 0) + (M.lama || 0);
  if (danni) p.push(fill(T.effects.damage, { value: signed(danni) }));
  if (M.salute) p.push(fill(T.effects.health, { value: signed(M.salute) }));
  if (M.vel) p.push(plural(T.effects.steps, Math.abs(M.vel), { value: signed(M.vel) }));
  if (M.cura) p.push(fill(T.effects.healthPerRound, { value: signed(M.cura) }));
  return p.join(', ');
};
export const tintFor = (tint: Tincture | null): (TinctureEffect & { text: string }) | null =>
  tint && { ...TINT[tint], text: tintText(TINT[tint]) };
/** Steps of a creature with its colour and its chief: whoever walks makes at least one. The tower does not walk. */
export const stepsOf = (base: number, tint: TinctureEffect, chief: Partial<ChiefSpec>): number =>
  base && Math.max(1, base + (tint.vel || 0) + (chief.passi || 0));
