/* The heraldic tinctures: what the colour of a figure does. */
import { MINIMO } from './creatures.ts';
import type { ChiefSpec, Tincture, TinctureEffect } from './types.ts';

export const TINTS: Tincture[] = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];
/* Colori della figura: vantaggio e svantaggio in punti interi; minimo MINIMO per salute e danno, 1 per i passi. Uguali per tutte le creature. */
export const TINT: Record<Tincture, TinctureEffect> = {
  rosso: { lama: 10, salute: -10 },
  verde: { salute: 10, danno: -10 },
  nero: { danno: 10, vel: -1, salute: -10 },
  oro: { salute: 10, vel: -2 },
  azzurro: { vel: 2, danno: -10 },
  argento: { vel: 2, salute: -10 }
};
const tintText = (M: TinctureEffect): string => {
  const p: string[] = [];
  if (M.lama)
    p.push(`${M.lama > 0 ? '+' : '−'}${Math.abs(M.lama)} danni da vicino${M.lama > 0 ? ' (non in risposta)' : ''}`);
  if (M.danno)
    p.push(`${M.danno > 0 ? '+' : '−'}${Math.abs(M.danno)} danni${M.danno < 0 ? ` (minimo ${MINIMO})` : ''}`);
  if (M.salute) p.push(`${M.salute > 0 ? '+' : '−'}${Math.abs(M.salute)} salute`);
  if (M.vel)
    p.push(
      `${M.vel > 0 ? '+' : '−'}${Math.abs(M.vel)} ${Math.abs(M.vel) === 1 ? 'passo' : 'passi'}${M.vel < 0 ? ' (minimo 1)' : ''}`
    );
  return p.join(', ');
};
export const tintFor = (tint: Tincture | null): (TinctureEffect & { text: string }) | null =>
  tint && { ...TINT[tint], text: tintText(TINT[tint]) };
/** Steps of a creature with its colour and its chief: whoever walks makes at least one. The tower does not walk. */
export const stepsOf = (base: number, tint: TinctureEffect, chief: Partial<ChiefSpec>): number =>
  base && Math.max(1, base + (tint.vel || 0) + (chief.passi || 0));
