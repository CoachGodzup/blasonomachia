/* The chiefs: an advantage for the whole army, at a fixed price. */
import type { ChiefId, ChiefSpec } from './types.ts';

/* Capi: lo stesso prezzo per tutti, CAPO_COSTO di salute a ogni pedina; si regola il vantaggio. Mai per la torre. */
export const CAPO_COSTO = 10;
export const CAPI: Record<ChiefId, ChiefSpec> = {
  spada: { lama: 10, text: '+10 danni a chi colpisce da vicino (non quando risponde), aquile comprese' },
  aquila: { passi: 4, passiLento: 2, text: '+4 passi a tutti; ai giganti +2' },
  croce: { cura: 20, text: 'a inizio round ogni pedina ferita recupera 20 di salute' },
  cannone: { scoppio: 10, text: 'chi attacca fa 10 danni anche ai nemici accanto al bersaglio' },
  api: { ogni: 2, recluta: 10, text: 'una recluta ogni 2 round invece di 3, con 10 di salute in più' },
  corona: { rinforzo: 20, text: 'a ogni recluta tutte le pedine guadagnano +20 di salute massima' },
  arco: { mira: 10, text: '+10 danni a chi tira: arcieri, centauri e fucilieri' },
  leone: { impeto: 10, text: 'Impeto: +10 danni a chi colpisce dopo almeno 2 passi (non quando risponde)' },
  cinghiale: { zanne: 10, text: 'Zanne: +10 danni a chi risponde a un attacco' },
  gigante: { sfondamento: 1, text: 'Sfondamento: le spinte dei tuoi attacchi spingono di 1 esagono in più' },
  lupo: { preda: 10, text: 'Preda: chi abbatte un nemico attaccandolo recupera 10 di salute' },
  viverna: { scaglie: 10, text: 'Scaglie: i tiri da 3 esagoni o più fanno 10 danni in meno' },
  giglio: { mana: 1, text: '+1 mana a round' }
};
