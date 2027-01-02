/* Outlines of hexes, as SVG. */
import { HH, HW, hexCenter, key } from '../core/hex.ts';
import type { Pair, Point, Step } from '../core/types.ts';

export type Vertex = [x: number, y: number];

export const pts = (list: Vertex[]) => list.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');

const EDGE_NB_EVEN: Pair[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1]
];
const EDGE_NB_ODD: Pair[] = [
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 0],
  [0, -1]
];
export const hexVerts = (c: Point): Vertex[] => [
  [c.x, c.y - HH],
  [c.x + HW, c.y - HH / 2],
  [c.x + HW, c.y + HH / 2],
  [c.x, c.y + HH],
  [c.x - HW, c.y + HH / 2],
  [c.x - HW, c.y - HH / 2]
];
/** The neighbour beyond each side, in the order of the vertices: side i goes from vertex i to the next one. */
export const beyondSides = (q: number, r: number): Pair[] =>
  (r & 1 ? EDGE_NB_ODD : EDGE_NB_EVEN).map(([dq, dr]) => [q + dq, r + dr]);
/* Lati dell'esagono (q, r) oltre i quali vale test(q, r): tracciato SVG. */
export function edgePath(q: number, r: number, test: (q: number, r: number) => boolean): string {
  const v = hexVerts(hexCenter(q, r));
  return beyondSides(q, r)
    .map(([a, b], i) => (test(a, b) ? `M${pts([v[i]])}L${pts([v[(i + 1) % 6]])}` : ''))
    .join('');
}
/* Bordo spesso e tratteggiato attorno all'area di movimento (unione degli esagoni raggiungibili). */
export function reachBorderSvg(reach: Map<string, Step>): string {
  const dest = [...reach].filter(([, v]) => v.d > 0).map(([k]) => k),
    set = new Set(dest);
  const d = dest.map(k => edgePath(...(k.split(',').map(Number) as Pair), (q, r) => !set.has(key(q, r)))).join('');
  if (!d) return '';
  return `<g pointer-events="none" fill="none" stroke-linecap="round"><path d="${d}" stroke="rgba(8,14,22,.6)" stroke-width="7.5"/><path d="${d}" stroke="#d3eaff" stroke-width="4.2" stroke-dasharray="11 7"/></g>`;
}
/** The yellow arrow that shows where a unit is taken, by a push or by the ice. */
export function arrowSvg(a: Point, b: Point): string {
  const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  return `<path d="${d}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="${d}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/>`;
}
