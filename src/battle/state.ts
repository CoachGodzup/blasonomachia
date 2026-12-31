/* Lo stato condiviso della pagina di battaglia: i moduli che la compongono lo leggono e lo cambiano da qui. */
import { T, unitName } from '../i18n/index.ts';
import { key } from '../core/rules.ts';
import type { FloatKind, GameState, Hex, Outcome, Pair, Point, Side, Step, Tincture, Unit } from '../core/types.ts';
import { drawingOf } from '../shared/heraldry.ts';
import type { Effect, Shot } from './effects.ts';

export type Battle = GameState & { fx: (Effect | Shot)[] };
export interface LogLine {
  side: Side | 'sys';
  html: string;
  cls: string;
}
export interface Floater extends Point {
  text: string;
  kind: FloatKind;
  t0: number;
}
/** Arrow left for a moment where a unit was pushed. */
export interface Trail {
  from: Point;
  to: Point;
  t0: number;
}
/** What the pointer is on: an enemy to hit or a hex to walk to. */
export interface Aim {
  act?: Unit;
  foe?: Unit;
  o?: Outcome;
  step?: Step;
}
export interface Interface {
  hover: Pair | null;
  /** The blow the computer is about to give. */
  show: Aim | null;
  /** Chosen spell, waiting for its target. */
  spell: { bg: Tincture; forza: number; start: Hex | null } | null;
  /** Spell that cannot be cast, explained in the hint. */
  note: Tincture | null;
  /** The one open sheet of details: a team's unit card or a spell. */
  info: Side | Tincture | null;
  /** Enemy touched once, by key: a second touch strikes. */
  confirm: string | null;
}
/** Hexes to highlight, by key. */
export interface BoardContext {
  act: Unit | null;
  reach: Map<string, Step>;
  atk: Set<string>;
  primary: Set<string>;
  splash: Set<string>;
  pick: Set<string>;
  spellKind: 'difesa' | 'offensiva' | null;
}

export let S: Battle;
export const setS = (value: Battle): void => {
  S = value;
};
export let duo = false;
export const setDuo = (value: boolean): void => {
  duo = value;
};
export const floats: Floater[] = [];
export const trails: Trail[] = [];
export let handover = 0; // timer del cambio di mano: finché corre, i comandi sono fermi
export const setHandover = (value: number): void => {
  handover = value;
};

export const now = () => performance.now();
export const ui: Interface = { hover: null, show: null, spell: null, note: null, info: null, confirm: null };
export const seat = (): Side => (duo ? S.turn : 'A');
export const mine = () => !S.over && S.turn === seat() && !handover;
export const nameOf = (u: Unit) => (u.tower ? T.creatures.torre.name : unitName(u.cre, u.tid));
export const teamOf = (side: Side) => (side === 'A' ? 1 : 2);
export const tokenId = (u: Unit) => `tk-${drawingOf(u.cre, u.donna)}-${u.tid || 'nat'}`;
export const siteNote = (): string => {
  const site = ui.hover && S.map.cells.get(key(...ui.hover))?.site;
  return site ? ` · ${T.sites[site].name}: ${T.sites[site].text}` : '';
};

/* Riscrive un contenitore solo se è cambiato: rifarlo uguale butterebbe via l'elemento che si sta premendo, e il clic andrebbe perso */
const painted = new WeakMap<Element, string>();
export const paint = (el: Element, html: string) => {
  if (painted.get(el) !== html) {
    el.innerHTML = html;
    painted.set(el, html);
  }
};
