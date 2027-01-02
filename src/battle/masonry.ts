/* Stone blocks as big as a hex, for walls and houses. */
import { HH, HW } from '../core/hex.ts';
import { hexVerts, type Vertex } from './hexes.ts';

/** The outline of the top of a block, as high as `height`. */
export const topOf = (height: number): Vertex[] => hexVerts({ x: 0, y: -height });
/* Where the stones of a course begin: one course and the next are staggered */
const EVEN = [0, 12, 24],
  ODD = [0, 6, 18, 30];

/** One of the two front faces, left or right; `extra` is drawn on top of the stones, flat, and slants with them. */
export function face(side: 'left' | 'right', height: number, courses: number, tones: string[], extra = ''): string {
  const rowH = height / courses,
    slant = HH / 2 / HW;
  const stones = Array.from({ length: courses }, (_, row) => {
    const starts = row % 2 ? ODD : EVEN,
      up = row * rowH;
    return starts
      .map((from, i) => {
        const to = starts[i + 1] ?? HW;
        return `<rect x="${from}" y="${up}" width="${to - from}" height="${rowH}" fill="${tones[(i + row * 2) % tones.length]}"/><path d="M${from + 1.5} ${up + 1.6} H${to - 1.5}" stroke="#fff" stroke-width="1.2" opacity=".45"/>`;
      })
      .join('');
  });
  const matrix = side === 'left' ? `1 ${slant} 0 1 ${-HW} ${HH / 2 - height}` : `1 ${-slant} 0 1 0 ${HH - height}`;
  return `<g transform="matrix(${matrix})">${stones.join('')}${extra}</g>`;
}
