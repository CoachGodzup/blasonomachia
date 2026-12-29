/* The chiefs: an advantage for the whole army, at a fixed price. */
import type { ChiefId, ChiefSpec } from './types.ts';

/* Capi: lo stesso prezzo per tutti, CAPO_COSTO di salute a ogni pedina; si regola il vantaggio. Mai per la torre. */
export const CAPO_COSTO = 10;
export const CAPI: Record<ChiefId, ChiefSpec> = {
  spada: { lama: 10, text: '+10 danni da vicino' },
  aquila: { passi: 2, text: '+2 passi a tutti' },
  croce: { cura: 20, text: 'a inizio round ogni pedina recupera 20 di salute' },
  cannone: { scoppio: 10, text: '10 danni anche ai nemici accanto al bersaglio' },
  api: { ogni: 2, recluta: 10, text: 'una recluta ogni 2 round invece di 3, con +10 salute' },
  arco: { mira: 10, text: '+10 danni a chi tira' },
  spinta: { spinta: 1, bordo: 20, text: '+1 spinta, anche ai giganti; contro il muro 20 danni' },
  luna: { sorso: 0.5, text: 'chi attacca recupera metà del danno' },
  giglio: { mana: 1, text: '+1 mana a round' }
};
