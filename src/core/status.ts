/* Why a unit is blocked or looks different. A module of its own to keep game.ts under the max-lines ceiling. */
import { canAct, isStone } from './game.ts';
import type { Unit } from './types.ts';

/** The board badge covers stone, reload and trapped; the card title adds rooted. */
export type UnitStatus = 'stone' | 'reload' | 'trapped' | 'rooted';

export const unitStatus = (u: Unit): UnitStatus | null => {
  if (isStone(u)) return 'stone';
  if (u.reload || u.idle === 'ricarica') return 'reload';
  if (!u.tower && !u.done && !canAct(u)) return 'trapped';
  if (u.rooted && !u.done) return 'rooted';
  return null;
};
