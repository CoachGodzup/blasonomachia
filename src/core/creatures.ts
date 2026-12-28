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
    ruggito: true,
    abil: 'Assalto: +10 danni se prima fa almeno 2 passi. Ruggito: se si muove e non attacca, i nemici accanto non si muovono al loro turno.'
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
    cuori: 50,
    danno: 20,
    vel: 4,
    spinge: 1,
    rincorsa: true,
    abil: 'Carica: spinge di 1 se prima fa almeno 2 passi.'
  },
  gigante: {
    name: 'Gigante',
    ruolo: 'terra',
    cuori: 60,
    danno: 20,
    vel: 2,
    fermo: true,
    terremoto: true,
    abil: 'Colosso: non attacca e non risponde. Terremoto: a ogni mossa colpisce tutti i nemici accanto e abbatte gli alberi.'
  },
  aquila: {
    name: 'Aquila',
    ruolo: 'volo',
    cuori: 30,
    danno: 10,
    vel: 6,
    fly: true,
    fugge: 3,
    distrae: true,
    fem: true,
    abil: 'Mordi e fuggi: il nemico colpito non risponde più per il round, e lei può scappare di 3 passi.'
  },
  grifone: {
    name: 'Grifone',
    ruolo: 'volo',
    cuori: 40,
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
    abil: 'Sguardo di pietra: chi è colpito non risponde e perde la prossima mossa.'
  },
  arciere: {
    name: 'Arciere',
    ruolo: 'tiro',
    cuori: 30,
    danno: 30,
    vicino: 10,
    vel: 2,
    range: 4,
    abil: 'Tira senza risposta. Da vicino fa 10 danni.'
  },
  centauro: {
    name: 'Centauro',
    ruolo: 'tiro',
    cuori: 60,
    danno: 10,
    vicino: 10,
    vel: 5,
    range: 3,
    abil: 'Tira senza risposta, e corre.'
  },
  fuciliere: {
    name: 'Fuciliere',
    ruolo: 'tiro',
    cuori: 30,
    danno: 40,
    vicino: 10,
    vel: 2,
    range: 3,
    ricarica: true,
    abil: 'Tira, poi ricarica per un round. Da vicino fa 10 danni.'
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
    abil: 'Chi la perde è sconfitto. A inizio round tira al nemico più vicino e ridà 10 di salute agli amici accanto.'
  }
};
export const ROSTER = (Object.keys(CREATURES) as CreatureId[]).filter((c): c is BeastId => c !== 'torre');
