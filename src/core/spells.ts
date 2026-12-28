/* The six spells, one for each background colour. */
import type { SpellSpec, Tincture } from './types.ts';

/* ---------- Magie ----------
   Lo sfondo di un campo dà la magia del suo colore; la forza (1, 2 o 3) è quanto scudo occupa quel colore: un quarto 1, metà 2, tre quarti o tutto 3.
   Costa tanto mana quanto la forza (+1 a round, massimo MANA_MAX). Si lancia al posto dell'attacco della pedina che sta muovendo.
   Metalli (oro, argento): difesa. Gli altri: attacco. Ogni lista ha tre valori, per forza 1, 2 e 3. */
export const MANA_MAX = 4;
/** Damage of a burning hex to whoever stands in it. */
export const FUOCO = 10;
export const SPELLS = {
  oro: {
    name: "Cupola d'Aurora",
    kind: 'zona',
    fx: 'scudo',
    dif: true,
    raggio: [0, 1, 2],
    dura: [0, 1, 1],
    text: (f: number): string =>
      `Cupola su ${[1, 7, 19][f - 1]} ${f === 1 ? 'esagono' : 'esagoni'}: gli alleati dentro non subiscono danni, spinte o urti${f > 1 ? ' fino a fine del round dopo' : ' fino a fine round'}`
  },
  argento: {
    name: 'Rugiada Lunare',
    kind: 'amico',
    fx: 'cura',
    dif: true,
    cura: [30, 50, Infinity],
    vicini: [0, 20, 30],
    text: (f: number): string =>
      [
        'Cura 30 a una pedina alleata',
        'Cura 50 a una pedina alleata e 20 alle vicine',
        'Salute piena a una pedina alleata, cura 30 alle vicine e toglie la pietra'
      ][f - 1]
  },
  rosso: {
    name: 'Rogo',
    kind: 'zona',
    fx: 'rosso',
    raggio: [0, 1, 1],
    danno: [10, 20, 30],
    brucia: [1, 2, 2],
    text: (f: number): string =>
      `${SPELLS.rosso.danno[f - 1]} danni ai nemici su ${[1, 7, 7][f - 1]} ${f === 1 ? 'esagono' : 'esagoni'}; il fuoco resta ${[1, 2, 2][f - 1]} round e brucia (−${FUOCO}) chi è dentro`
  },
  azzurro: {
    name: 'Maremoto',
    kind: 'linea',
    fx: 'azzurro',
    lung: [3, 5, 9],
    spinta: [1, 2, 3],
    danno: [0, 10, 30],
    text: (f: number): string =>
      `Un'onda su ${f === 3 ? 'tutta la riga' : `una riga di ${[3, 5][f - 1]} esagoni`}: spinge i nemici di ${f} ${f === 1 ? 'esagono' : 'esagoni'}${f > 1 ? ` e fa ${SPELLS.azzurro.danno[f - 1]} danni` : ''}`
  },
  nero: {
    name: 'Abisso',
    kind: 'nemico',
    fx: 'nero',
    danno: [20, 40, Infinity],
    fermi: 40,
    voragine: [0, 0, 2],
    text: (f: number): string =>
      [
        '20 danni a un nemico',
        '40 danni a un nemico',
        'Un nemico muore (il gigante perde 40); se cade, lì si apre una voragine per 2 round'
      ][f - 1]
  },
  verde: {
    name: 'Bosco Vivo',
    kind: 'zona',
    fx: 'verde',
    alberi: [1, 2, 3],
    morso: [10, 20, 30],
    text: (f: number): string =>
      `${f} ${f === 1 ? 'albero' : 'alberi'} accanto al bersaglio: i nemici vicini restano radicati (non si muovono alla prossima mossa) e perdono ${SPELLS.verde.morso[f - 1]} di salute; Rogo o il Terremoto del gigante sradicano gli alberi`
  }
} satisfies Record<Tincture, SpellSpec>;
