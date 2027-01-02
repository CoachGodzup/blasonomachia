/* The ice of the board: one sheet, in flat tones that darken in steps towards its shore. */
import { hexCenter, key } from '../core/hex.ts';
import type { MapCell } from '../core/types.ts';
import { edgePath, hexVerts, pts } from './hexes.ts';

const STEPS: [colour: string, width: number][] = [
  ['#1ca4ea', 32],
  ['#0f86cf', 20],
  ['#0a67ad', 9]
];
export function iceSvg(cells: Iterable<MapCell>): string {
  const ice = [...cells].filter(c => c.ice);
  if (!ice.length) return '';
  const solid = new Set(ice.map(c => key(c.q, c.r))),
    hexes = ice.map(c => `<polygon points="${pts(hexVerts(hexCenter(c.q, c.r)))}"/>`).join(''),
    shore = ice.map(c => edgePath(c.q, c.r, (q, r) => !solid.has(key(q, r)))).join(''),
    steps = STEPS.map(([colour, width]) => `<path d="${shore}" stroke="${colour}" stroke-width="${width}"/>`).join('');
  return `<clipPath id="ice-sheet">${hexes}</clipPath><g pointer-events="none" stroke-linejoin="round" stroke-linecap="round"><g fill="#3cc4ff">${hexes}</g><g clip-path="url(#ice-sheet)" fill="none">${steps}</g><g fill="none" stroke="#d6f4ff" stroke-width="1" opacity=".7">${hexes}</g><path d="${shore}" fill="none" stroke="#07457a" stroke-width="2.4"/></g>`;
}
