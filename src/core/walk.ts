/* Where a unit can go: step by step on the ground, above everything for whoever flies, and straight on over the ice. */
import { C, isWall, unitAt } from './game.ts';
import { slides } from './ground.ts';
import { fromCube, inBoard, key, neighbors, toCube } from './hex.ts';
import type { Hex, Pair, Step, Unit } from './types.ts';

/** The hexes crossed by a single step from `from` onto `to`, the last one being where it ends. Usually just `to`; on the ice one
    goes on to its shore, or stops before whatever is in the way. Nobody walks into a crevasse: only a push takes one there. */
export function glide(u: Unit, from: Hex, to: Pair): Pair[] {
  const blocked = (q: number, r: number) => !inBoard(q, r) || isWall(q, r) || (unitAt(q, r) ?? u) !== u;
  const path = [to];
  if (blocked(...to)) return path;
  const a = toCube(from.q, from.r),
    b = toCube(...to);
  for (let [q, r] = to; slides(u, { q, r }); path.push([q, r])) {
    const k = path.length;
    [q, r] = fromCube(b.x + (b.x - a.x) * k, b.y + (b.y - a.y) * k, b.z + (b.z - a.z) * k);
    if (blocked(q, r)) break;
  }
  return path;
}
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
    for (const side of neighbors(c.q, c.r)) {
      const over = glide(u, c, side),
        [q, r] = over.pop()!,
        k = key(q, r);
      if (!inBoard(q, r) || seen.has(k)) continue;
      const taken = isWall(q, r) || !!unitAt(q, r);
      if (taken && !fly) continue;
      seen.add(k);
      const step: Step = { q, r, d: c.d + 1, ...(over.length && { over }) };
      queue.push(step);
      if (!taken) res.set(k, step);
    }
  }
  return res;
}
/** The step that takes the unit to a hex, or that crosses it sliding: whoever points at the ice means to slide over it. */
export function stepTo(u: Unit, q: number, r: number): Step | undefined {
  const steps = reachable(u);
  return steps.get(key(q, r)) ?? [...steps.values()].find(s => s.over?.some(([a, b]) => a === q && b === r));
}
