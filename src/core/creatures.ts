/* The creatures and their numbers. */
import type { BeastId, CreatureId, CreatureSpec } from './types.ts';

/** Health and damage never go below this. */
export const MINIMO = 10;
/* cuori, danno; vicino = danno di chi tira da adiacente; spinge = esagoni di spinta; rincorsa = solo dopo almeno 2 passi */
export const CREATURES: Record<CreatureId, CreatureSpec> = {
  leone: {
    ruolo: 'terra',
    cuori: 60,
    danno: 30,
    vel: 4,
    ruggito: true
  },
  cinghiale: {
    ruolo: 'terra',
    cuori: 70,
    danno: 20,
    vel: 4,
    spinge: 1
  },
  cavallo: {
    ruolo: 'terra',
    cuori: 50,
    danno: 20,
    vel: 5,
    assalto: 10,
    spinge: 1,
    rincorsa: true
  },
  gigante: {
    ruolo: 'terra',
    cuori: 80,
    danno: 20,
    vel: 2,
    spinge: 1,
    fermo: true,
    terremoto: true
  },
  aquila: {
    ruolo: 'volo',
    cuori: 20,
    danno: 20,
    vel: 6,
    fly: true,
    fugge: 3,
    distrae: true,
    picchiata: 10
  },
  grifone: {
    ruolo: 'volo',
    cuori: 50,
    danno: 20,
    vel: 5,
    fly: true,
    spinge: 1
  },
  angelo: {
    ruolo: 'volo',
    cuori: 60,
    danno: 20,
    vel: 4,
    fly: true,
    protegge: 10
  },
  viverna: {
    ruolo: 'volo',
    cuori: 40,
    danno: 20,
    vel: 5,
    range: 2,
    fly: true,
    pietrifica: true
  },
  arciere: {
    ruolo: 'tiro',
    cuori: 30,
    danno: 30,
    vicino: 10,
    vel: 2,
    range: 4
  },
  centauro: {
    ruolo: 'tiro',
    cuori: 50,
    danno: 20,
    vicino: 10,
    vel: 5,
    range: 3
  },
  fuciliere: {
    ruolo: 'tiro',
    cuori: 40,
    danno: 40,
    vicino: 10,
    vel: 2,
    range: 3,
    ricarica: true
  },
  bombarda: {
    ruolo: 'tiro',
    cuori: 30,
    danno: 20,
    vel: 1,
    minima: 3,
    range: 5,
    sparpaglia: 1
  },
  torre: {
    ruolo: 'torre',
    cuori: 90,
    danno: 10,
    vel: 0,
    range: 3,
    fermo: true
  }
};
export const ROSTER = (Object.keys(CREATURES) as CreatureId[]).filter((c): c is BeastId => c !== 'torre');
