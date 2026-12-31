/* The six spells, one for each background colour. */
import { T, fill, plural } from '../i18n/index.ts';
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
    kind: 'zona',
    fx: 'scudo',
    dif: true,
    raggio: [0, 1, 2],
    dura: [0, 1, 1]
  },
  argento: {
    kind: 'amico',
    fx: 'cura',
    dif: true,
    cura: [30, 50, Infinity],
    vicini: [0, 20, 30]
  },
  rosso: {
    kind: 'zona',
    fx: 'rosso',
    raggio: [0, 1, 1],
    danno: [10, 20, 30],
    brucia: [1, 2, 2]
  },
  azzurro: {
    kind: 'linea',
    fx: 'azzurro',
    lung: [3, 5, 9],
    spinta: [1, 2, 3],
    danno: [0, 10, 30]
  },
  nero: {
    kind: 'nemico',
    fx: 'nero',
    danno: [20, 40, Infinity],
    voragine: [0, 0, 2]
  },
  verde: {
    kind: 'zona',
    fx: 'verde',
    alberi: [1, 2, 3],
    morso: [10, 20, 30]
  }
} satisfies Record<Tincture, SpellSpec>;
/** What a spell does at a given strength, in words. */
export function spellText(bg: Tincture, f: number): string {
  const W = T.spells,
    i = f - 1,
    hexes = (n: number) => plural(T.hexes, n);
  switch (bg) {
    case 'oro':
      return fill(f > 1 ? W.oro.nextRound : W.oro.thisRound, { cells: hexes([1, 7, 19][i]) });
    case 'argento':
      return W.argento.texts[i];
    case 'rosso':
      return plural(W.rosso.text, SPELLS.rosso.brucia[i], {
        damage: SPELLS.rosso.danno[i],
        cells: hexes([1, 7, 7][i]),
        fire: FUOCO
      });
    case 'azzurro': {
      const { lung, danno } = SPELLS.azzurro,
        values = { cells: hexes(lung[i]), push: f },
        wave = fill(f === 3 ? W.azzurro.row : W.azzurro.line, values);
      return danno[i] ? wave + fill(W.azzurro.andDamage, { damage: danno[i] }) : wave;
    }
    case 'nero':
      return W.nero.texts[i];
    case 'verde':
      return plural(W.verde.text, f, { damage: SPELLS.verde.morso[i] });
  }
}
