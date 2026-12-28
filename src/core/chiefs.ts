/* The chiefs: an advantage for the whole army, at a fixed price. */
import type { ChiefId, ChiefSpec } from './types.ts';

/* Capi: lo stesso prezzo per tutti, CAPO_COSTO di salute a ogni pedina; si regola il vantaggio. Mai per la torre. */
export const CAPO_COSTO = 10;
export const CAPI: Record<ChiefId, ChiefSpec> = {
  spada: { lama: 10, text: '+10 danni a chi colpisce da vicino (non quando risponde)' },
  aquila: { passi: 3, text: '+3 passi a tutti' },
  croce: { cura: 20, text: 'a inizio round ogni pedina ferita recupera 20 di salute' },
  cannone: { scoppio: 10, text: 'chi attacca fa 10 danni anche ai nemici accanto al bersaglio' },
  api: { ogni: 2, recluta: 10, text: 'una recluta ogni 2 round invece di 3, con 10 di salute in più' },
  arco: { mira: 10, text: '+10 danni a chi tira: arcieri, centauri e fucilieri' },
  spinta: { spinta: 1, text: 'chi colpisce da vicino spinge di 1 esagono in più' },
  luna: { preda: 10, text: 'chi abbatte un nemico attaccandolo recupera 10 di salute' },
  giglio: { mana: 1, text: '+1 mana a round' }
};
