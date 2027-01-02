/* Where a unit can go: step by step on the ground, above everything for whoever flies. */
import { C, isWall, unitAt } from './game.ts';
import { inBoard, key, neighbors } from './hex.ts';
import type { Step, Unit } from './types.ts';

/** Every hex where the unit can end its walk, with the fewest steps to get there: each hex is looked at once, nearest first. */
export function reachable(u: Unit): Map<string, Step> {
  const here: Step = { q: u.q, r: u.r, d: 0 },
    res = new Map([[key(u.q, u.r), here]]);
  if (u.rooted) return res;
  const { fly } = C(u),
    budget = u.vel - u.moved,
    seen = new Set(res.keys()),
    queue = [here];
  for (const c of queue) {
    if (c.d >= budget) break;
    for (const [q, r] of neighbors(c.q, c.r)) {
      const k = key(q, r);
      if (!inBoard(q, r) || seen.has(k)) continue;
      const taken = isWall(q, r) || !!unitAt(q, r);
      if (taken && !fly) continue;
      seen.add(k);
      const step: Step = { q, r, d: c.d + 1 };
      queue.push(step);
      if (!taken) res.set(k, step);
    }
  }
  return res;
}
