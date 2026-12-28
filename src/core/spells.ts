/* The six spells, one for each background colour. */
import type { SpellSpec, Tincture } from './types.ts';

/* ---------- Magie ----------
   Lo sfondo di un campo dà la magia del suo colore; la forza (1, 2 o 3) è quanto scudo occupa quel colore: un quarto 1, metà 2, tre quarti o tutto 3.
   Costa tanto mana quanto la forza (+1 a round, massimo MANA_MAX). Si lancia al posto dell'attacco della pedina che sta muovendo.
   Metalli (oro, argento): difesa. Gli altri: attacco. Ogni lista ha tre valori, per forza 1, 2 e 3. */
export const MANA_MAX = 4;
/** Damage of a burning hex to whoever stands in it. */
export const FUOCO = 10;
const esagoni = (n: number) => (n === 1 ? '1 esagono' : `${n} esagoni`);
export const SPELLS = {
  oro: {
    name: "Cupola d'Aurora",
    kind: 'zona',
    fx: 'scudo',
    dif: true,
    raggio: [0, 1, 2],
    dura: [0, 1, 1],
    text: (f: number): string =>
      `Fino alla fine ${f === 1 ? 'del round' : 'del prossimo round'}, niente danni né spinte agli alleati su ${esagoni([1, 7, 19][f - 1])}`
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
        'Cura 30 a un alleato',
        'Cura 50 a un alleato e 20 ai vicini',
        'Guarisce del tutto un alleato, anche dalla pietra, e cura 30 ai vicini'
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
      `${SPELLS.rosso.danno[f - 1]} danni su ${esagoni([1, 7, 7][f - 1])}; il fuoco resta ${[1, 2, 2][f - 1]} round e toglie ${FUOCO} a chi è dentro`
  },
  azzurro: {
    name: 'Maremoto',
    kind: 'linea',
    fx: 'azzurro',
    lung: [3, 5, 9],
    spinta: [1, 2, 3],
    danno: [0, 10, 30],
    text: (f: number): string =>
      `Un'onda ${f === 3 ? 'su tutta la riga' : `di ${esagoni([3, 5][f - 1])}`} spinge i nemici di ${f}${f > 1 ? ` e fa ${SPELLS.azzurro.danno[f - 1]} danni` : ''}`
  },
  nero: {
    name: 'Abisso',
    kind: 'nemico',
    fx: 'nero',
    danno: [20, 40, Infinity],
    voragine: [0, 0, 2],
    text: (f: number): string =>
      ['20 danni a un nemico', '40 danni a un nemico', 'Un nemico muore e lì si apre una voragine per 2 round'][f - 1]
  },
  verde: {
    name: 'Bosco Vivo',
    kind: 'zona',
    fx: 'verde',
    alberi: [1, 2, 3],
    morso: [10, 20, 30],
    text: (f: number): string =>
      `${f} ${f === 1 ? 'albero' : 'alberi'}: i nemici accanto perdono ${SPELLS.verde.morso[f - 1]} di salute e saltano il prossimo movimento`
  }
} satisfies Record<Tincture, SpellSpec>;
