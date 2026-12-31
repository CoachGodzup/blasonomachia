/* How tinctures and shields are drawn. What they do is in the rules, how they are called in src/i18n. */
import type { BeastId, ChiefId, CreatureId, Tincture } from '../core/types.ts';
import type { Drawing } from './assets.ts';

interface TinctureLook {
  hex: string;
  /** Gradient and hatching of the editor's shield, by id. */
  grad: string | null;
  pat: string | null;
}
export const LOOKS: Record<Tincture, TinctureLook> = {
  oro: { hex: '#E0A81E', grad: 'g-oro', pat: 'oro' },
  argento: { hex: '#C9D0D8', grad: 'g-argento', pat: null },
  rosso: { hex: '#C62828', grad: null, pat: 'rosso' },
  azzurro: { hex: '#1E5AA8', grad: null, pat: 'azzurro' },
  nero: { hex: '#1B1B1F', grad: null, pat: 'nero' },
  verde: { hex: '#1B7F4B', grad: null, pat: 'verde' }
};

/** Outline of the shield in 300×360 coordinates. */
export const SHIELD_PATH = 'M 40 22 H 260 V 160 C 260 250 205 316 150 344 C 95 316 40 250 40 160 Z';

/** Shields saved when the bestiary had other creatures. */
export const OLD_CREATURES: Record<string, BeastId> = { fante: 'cinghiale', cavaliere: 'cavallo', lupo: 'cavallo' };

/** Shields saved when these chiefs had the name of a creature. */
export const OLD_CHIEFS: Record<string, ChiefId> = { gigante: 'spinta', lupo: 'luna' };

/** Easter egg chosen in the editor: only the drawing of the giant changes. */
export const drawingOf = (cre: CreatureId, woman?: boolean): Drawing =>
  cre === 'gigante' && woman ? 'gigante-femmina' : cre;
