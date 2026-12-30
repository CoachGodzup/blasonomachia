/* The chiefs: an advantage for the whole army, at a fixed price. */
import type { ChiefId, ChiefSpec } from './types.ts';

/* Capi: lo stesso prezzo per tutti, CAPO_COSTO di salute a ogni pedina; si regola il vantaggio. Mai per la torre. */
export const CAPO_COSTO = 10;
export const CAPI: Record<ChiefId, ChiefSpec> = {
  spada: { lama: 10 },
  aquila: { passi: 2 },
  croce: { cura: 20 },
  cannone: { scoppio: 10 },
  api: { ogni: 2, recluta: 10 },
  arco: { mira: 10 },
  spinta: { spinta: 1, bordo: 20 },
  luna: { sorso: 0.5 },
  giglio: { mana: 1 }
};
