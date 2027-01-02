/* The walls of the board: blocks of ashlar as big as their hex, with Guelph battlements where the wall ends. */
import type { Vertex } from './hexes.ts';
import { face, topOf } from './masonry.ts';

const HEIGHT = 20,
  INK = '#585858';
const LEFT = ['#9a9a9a', '#8a8a8a', '#a4a4a4'],
  RIGHT = ['#cccccc', '#bdbdbd', '#d8d8d8'];
/* The merlons along a side, as shares of its length */
const MERLONS: [from: number, to: number][] = [
  [0.03, 0.26],
  [0.385, 0.615],
  [0.74, 0.97]
];
/* The sides from the farthest to the nearest, so that the near ones cover the others */
const FAR_TO_NEAR = [5, 0, 4, 1, 3, 2];
const top = topOf(HEIGHT);

/** A box standing on four corners: the far sides first, then the near ones and the top. */
function box(corners: Vertex[], height: number): string {
  const middle = corners.reduce((sum, [x]) => sum + x, 0) / corners.length,
    at = ([x, y]: Vertex, up = 0) => `${x.toFixed(1)} ${(y - up).toFixed(1)}`;
  const sides = corners
    .map((a, i): [Vertex, Vertex] => [a, corners[(i + 1) % corners.length]])
    .sort(([a, b], [c, d]) => a[1] + b[1] - c[1] - d[1])
    .map(
      ([a, b]) =>
        `<path d="M${at(a)} L${at(b)} L${at(b, height)} L${at(a, height)} Z" fill="${(a[0] + b[0]) / 2 < middle ? LEFT[0] : RIGHT[0]}"/>`
    );
  return `${sides.join('')}<path d="M${corners.map(c => at(c, height)).join(' L')} Z" fill="#f2f2f2"/>`;
}
/** A stretch of parapet on a side of the top, from one share of its length to another. */
function parapet(side: number, from: number, to: number, height: number): string {
  const a = top[side],
    b = top[(side + 1) % 6];
  const corner = (along: number, inwards: number): Vertex => [
    (a[0] + (b[0] - a[0]) * along) * (1 - inwards),
    (a[1] + HEIGHT + (b[1] - a[1]) * along) * (1 - inwards) - HEIGHT
  ];
  return box([corner(from, 0), corner(to, 0), corner(to, 0.2), corner(from, 0.2)], height);
}
/** The wall of a hex. `joined` tells, side by side, where it goes on into another wall: there it has no battlements. */
export function rampartSvg(joined: boolean[]): string {
  const battlements = FAR_TO_NEAR.filter(side => !joined[side]).map(
    side => parapet(side, 0, 1, 4) + MERLONS.map(([from, to]) => parapet(side, from, to, 14)).join('')
  );
  return `<g stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"><path d="M${top.map(v => v.join(' ')).join(' L')} Z" fill="#bcbcbc" stroke="none"/>${face('left', HEIGHT, 3, LEFT)}${face('right', HEIGHT, 3, RIGHT)}${battlements.join('')}</g>`;
}
/** The red glow on a wall that can be struck. */
export const targetSvg = `<polygon points="${top.map(([x, y]) => `${x * 0.75},${(y + HEIGHT) * 0.75 - HEIGHT}`).join(' ')}" fill="rgba(232,84,68,.55)" stroke="#ffd0c7" stroke-width="3" stroke-linejoin="round"/>`;
