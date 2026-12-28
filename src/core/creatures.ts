/* The creatures and their numbers. */
import type { BeastId, CreatureId, CreatureSpec } from './types.ts';

/** Health and damage never go below this. */
export const MINIMO = 10;
/* cuori, danno; vicino = danno di chi tira da adiacente; spinge = esagoni di spinta; rincorsa = solo dopo almeno 2 passi */
export const CREATURES: Record<CreatureId, CreatureSpec> = {
  leone: {
    name: 'Leone',
    ruolo: 'terra',
    cuori: 40,
    danno: 20,
    vel: 4,
    assalto: 10,
    abil: 'Assalto: +10 danni se prima fa almeno 2 passi.'
  },
  cinghiale: {
    name: 'Cinghiale',
    ruolo: 'terra',
    cuori: 60,
    danno: 10,
    vel: 5,
    spinge: 1,
    abil: 'Spinta: sposta di 1 chi colpisce.'
  },
  cavallo: {
    name: 'Cavallo',
    ruolo: 'terra',
    cuori: 40,
    danno: 20,
    vel: 4,
    spinge: 1,
    rincorsa: true,
    abil: 'Carica: se prima fa almeno 2 passi, spinge di 1.'
  },
  gigante: {
    name: 'Gigante',
    ruolo: 'terra',
    cuori: 50,
    danno: 30,
    vel: 2,
    spinge: 2,
    fermo: true,
    terremoto: 10,
    abil: "Colosso: spinge di 2 chi colpisce. Nessuno può spostarlo. Terremoto: quando si muove, i nemici accanto alla casella d'arrivo perdono 10 di salute e gli alberi lì accanto vengono sradicati."
  },
  aquila: {
    name: 'Aquila',
    ruolo: 'volo',
    cuori: 40,
    danno: 10,
    vel: 6,
    fly: true,
    fugge: 3,
    distrae: true,
    torri: 2,
    fem: true,
    abil: 'Mordi e fuggi: distrae chi colpisce, che per questo round non risponde più a nessuno. Dopo il colpo ha sempre almeno 3 passi per scappare. Contro le torri fa danno doppio.'
  },
  grifone: {
    name: 'Grifone',
    ruolo: 'volo',
    cuori: 30,
    danno: 20,
    vel: 4,
    fly: true,
    spinge: 1,
    abil: 'Artigli: spinge di 1 chi colpisce.'
  },
  angelo: {
    name: 'Angelo',
    ruolo: 'volo',
    cuori: 70,
    danno: 10,
    vel: 4,
    fly: true,
    cura: 10,
    abil: 'Benedizione: a fine mossa ridà 10 di salute al vicino più ferito.'
  },
  viverna: {
    name: 'Viverna',
    ruolo: 'volo',
    cuori: 40,
    danno: 10,
    vel: 6,
    range: 2,
    fly: true,
    pietrifica: true,
    fem: true,
    abil: 'Sguardo di pietra: colpisce fino a 2 esagoni. Chi viene colpito diventa pietra: non risponde e perde la prossima mossa, mai due di fila.'
  },
  arciere: {
    name: 'Arciere',
    ruolo: 'tiro',
    cuori: 30,
    danno: 20,
    vicino: 10,
    vel: 2,
    range: 4,
    abil: 'Tira fino a 4 esagoni senza risposta. Da vicino fa 10 danni.'
  },
  centauro: {
    name: 'Centauro',
    ruolo: 'tiro',
    cuori: 60,
    danno: 10,
    vicino: 10,
    vel: 5,
    range: 3,
    abil: 'Tira fino a 3 esagoni senza risposta, e corre.'
  },
  fuciliere: {
    name: 'Fuciliere',
    ruolo: 'tiro',
    cuori: 30,
    danno: 30,
    vicino: 10,
    vel: 2,
    range: 3,
    ricarica: true,
    abil: 'Tira fino a 3 esagoni, poi ricarica per un round. Da vicino fa 10 danni.'
  },
  torre: {
    name: 'Torre',
    ruolo: 'torre',
    cuori: 120,
    danno: 10,
    vel: 0,
    range: 3,
    fermo: true,
    fem: true,
    abil: 'Da abbattere per vincere. A inizio round tira al nemico più vicino entro 3 esagoni e ridà 10 di salute agli amici accanto.'
  }
};
export const ROSTER = (Object.keys(CREATURES) as CreatureId[]).filter((c): c is BeastId => c !== 'torre');
