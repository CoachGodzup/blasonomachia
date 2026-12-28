/* The heraldic tinctures: what the colour of a figure does. */
import { CREATURES, MINIMO } from './creatures.ts';
import type { CreatureId, Tincture, TinctureEffect } from './types.ts';

export const TINTS: Tincture[] = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];
/* Colori della figura: vantaggio e svantaggio in punti interi; minimo MINIMO. Sul gigante i colori veloci valgono metà passi, i lenti non hanno effetto. */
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
  if (M.vel) p.push(`${M.vel > 0 ? '+' : '−'}${Math.abs(M.vel)} ${Math.abs(M.vel) === 1 ? 'passo' : 'passi'}`);
  return p.join(', ');
};
export const tintFor = (cre: CreatureId, tint: Tincture | null): (TinctureEffect & { text: string }) | null => {
  const M = tint && TINT[tint];
  if (!M) return null;
  if (CREATURES[cre]?.fermo && M.vel) {
    if (M.vel < 0) return null;
    const vel = Math.max(1, Math.floor(M.vel / 2));
    return { ...M, vel, text: tintText({ ...M, vel }) };
  }
  return { ...M, text: tintText(M) };
};
