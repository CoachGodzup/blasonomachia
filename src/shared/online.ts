/* The online game: what travels between the page and the server. Types, clock and state live here,
   so that the two sides cannot disagree on them. The messages of the page are in src/battle/online.ts. */
import type { Company, GameState, MapCell, Side, SpellTarget, Tincture } from '../core/types.ts';

/** One thing a player does, from choosing a pawn to ending the move. */
export type StepMsg =
  | { k: 'sel'; id: number }
  | { k: 'mov'; id: number; q: number; r: number }
  | { k: 'atk'; id: number; tgt: number }
  | { k: 'mag'; id: number; bg: Tincture; tgt: SpellTarget }
  | { k: 'end'; id: number };

/** Messages the page sends. */
export type ClientMsg = { t: 'act'; steps: StepMsg[] } | { t: 'resign' };

/** The clock of a match: both banks in milliseconds, whose turn it is, and since when (epoch). */
export interface WireClock {
  bank: Record<Side, number>;
  inc: number;
  turn: Side | null;
  at: number;
}

/** Ten minutes each, fifteen seconds back for every move. */
export const CLOCK_BANK = 10 * 60 * 1000,
  CLOCK_INC = 15 * 1000;

/** Messages the server sends. */
export type ServerMsg =
  | { t: 'waiting' }
  | {
      t: 'sync';
      engine: number;
      you: Side;
      code: string;
      case: Record<Side, Company>;
      stato: WireState;
      clock: WireClock;
    }
  | { t: 'act'; by: Side; steps: StepMsg[] }
  | { t: 'clock'; clock: WireClock }
  | { t: 'end'; winner: Side | null; why: string; reason: string; stato: WireState | null }
  | { t: 'away' }
  | { t: 'back' }
  | { t: 'error'; msg: string };

/** The state of a game as it travels: JSON has no Map, so the cells of the map are a list of pairs. */
export interface WireState extends Omit<GameState, 'map'> {
  map: Omit<GameState['map'], 'cells'> & { cells: [string, MapCell][] };
}

export const toWire = (S: GameState): WireState => ({ ...S, map: { ...S.map, cells: [...S.map.cells.entries()] } });

export const fromWire = (w: WireState): GameState => ({ ...w, map: { ...w.map, cells: new Map(w.map.cells) } });

/* Codes and tokens: short but unguessable, from the alphabet of the seeds (no letters that look alike). */
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const random = (n: number): string => {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => ABC[b % ABC.length]).join('');
};

/** An invite code: eight characters, about forty bits. `nuova` cannot be one, its `o` is not in the alphabet. */
export const newCode = () => random(8);

/** The secret of a player in a match: whoever holds it plays that side. */
export const newToken = () => random(20);
