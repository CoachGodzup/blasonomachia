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
/* Lati dell'esagono (q, r) oltre i quali vale test(q, r): tracciato SVG. */
export function edgePath(q: number, r: number, test: (q: number, r: number) => boolean): string {
  const v = hexVerts(hexCenter(q, r)),
    dirs = r & 1 ? EDGE_NB_ODD : EDGE_NB_EVEN;
  return dirs.map(([dq, dr], i) => (test(q + dq, r + dr) ? `M${pts([v[i]])}L${pts([v[(i + 1) % 6]])}` : '')).join('');
}
/** A thick outline around an area of hexes, given by key. */
function areaBorderSvg(area: Set<string>, colour: string, dash = ''): string {
  const d = [...area]
    .map(k => edgePath(...(k.split(',').map(Number) as Pair), (q, r) => !area.has(key(q, r))))
    .join('');
  if (!d) return '';
  return `<g pointer-events="none" fill="none" stroke-linecap="round"><path d="${d}" stroke="rgba(8,14,22,.6)" stroke-width="7.5"/><path d="${d}" stroke="${colour}" stroke-width="4.2"${dash && ` stroke-dasharray="${dash}"`}/></g>`;
}
/* Area di movimento: bordo azzurro tratteggiato */
export const reachBorderSvg = (reach: Map<string, Step>): string =>
  areaBorderSvg(new Set([...reach].filter(([, v]) => v.d > 0).map(([k]) => k)), '#d3eaff', '11 7');
/* Zona di tiro della bombarda: bordo arancione continuo */
export const coverBorderSvg = (cover: Set<string>): string => areaBorderSvg(cover, '#ff9d2e');
