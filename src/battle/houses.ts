/* The houses of the Grand Canal: low blocks of masonry with a flat terrace and arched windows. */
import { face, topOf } from './masonry.ts';

const HEIGHT = 25;
interface Paint {
  lit: string[];
  dark: string[];
  ink: string;
  roof: string;
}
const PAINTS: Paint[] = [
  { lit: ['#d9825c', '#cf7550', '#e0906b'], dark: ['#a95a3c', '#9d5034', '#b36445'], ink: '#6b3019', roof: '#c98f6c' },
  { lit: ['#e8bf6a', '#dfb259', '#eec97c'], dark: ['#b98d3f', '#ad8236', '#c3984a'], ink: '#75541a', roof: '#d8bd85' },
  { lit: ['#eadcc0', '#e0d0b0', '#f2e6ce'], dark: ['#b8a784', '#ac9b78', '#c2b190'], ink: '#6f6044', roof: '#d9ccb0' }
];
const windowAt = (x: number) =>
  `<path d="M${x} 20 V10 Q${x} 5 ${x + 4} 4 Q${x + 8} 5 ${x + 8} 10 V20 Z" fill="#26343f" stroke="#fbf3e2" stroke-width="2"/><path d="M${x + 4} 5 V20 M${x} 13 H${x + 8}" stroke="#fbf3e2" stroke-width="1"/><path d="M${x - 2} 21 h12" stroke="#fbf3e2" stroke-width="2.6"/>`;
const outline = (height: number, scale = 1) =>
  `M${topOf(height)
    .map(([x, y]) => `${x * scale} ${(y + height) * scale - height}`)
    .join(' L')} Z`;

/** `n` picks the colour. */
export function houseSvg(n: number): string {
  const { lit, dark, ink, roof } = PAINTS[n % PAINTS.length],
    windows = windowAt(8) + windowAt(24);
  return `<g stroke="${ink}" stroke-width="1.1" stroke-linejoin="round">${face('left', HEIGHT, 4, dark, windows)}${face('right', HEIGHT, 4, lit, windows)}<path d="${outline(HEIGHT)}" fill="${roof}"/><path d="${outline(HEIGHT - 2, 0.8)}" fill="${dark[0]}" fill-opacity=".45"/></g>`;
}
