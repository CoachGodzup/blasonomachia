/* What the ground does by itself: ice carries off whoever is struck or pushed on it, cracks turn to lava. */
import { T, fill } from '../i18n/index.ts';
import { C, S, label, on, then } from './game.ts';
import { key } from './hex.ts';
import { ERUPTION } from './themes.ts';
import type { Hex, MapCell, Unit } from './types.ts';

const cellAt = ({ q, r }: Hex): MapCell | undefined => S.map.cells.get(key(q, r));
/** On the ice a blow sets a unit sliding, until something stops it. Flyers do not touch the ground. */
export const slides = (u: Unit, at: Hex | null) => !!at && !C(u).fly && !!cellAt(at)?.ice;
/** Standing here when the next round starts costs the unit its life. */
export const doomed = (u: Unit, at: Hex) => !C(u).fly && S.round === ERUPTION - 1 && !!cellAt(at)?.melts;

/** Start of the round: a warning the round before, then the cracked hexes turn to lava with whoever stands on them. */
export function erupt(round: number): void {
  const cracks = [...S.map.cells.values()].filter(c => c.melts);
  if (!cracks.length) return;
  if (round === ERUPTION - 1) on.log('sys', T.log.cracksWarn);
  if (round !== ERUPTION) return;
  on.log('sys', T.log.cracksMelt);
  for (const c of cracks) {
    Object.assign(c, { melts: false, tree: false, prop: '', tile: 'lava', wall: 'acqua', road: false, decor: 'bolle' });
    on.fx(c, 'rosso', 0, c !== cracks[0]);
    const u = S.units.find(x => x.hp > 0 && x.q === c.q && x.r === c.r);
    if (!u || C(u).fly) continue;
    u.hp = 0;
    then(u.side, fill(T.log.sinks.lava, { who: label(u) }));
  }
}
