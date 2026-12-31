/* The close-up on a blow, for small screens: only the sums, no page. */
import { HH, HW, VBH, VBW } from '../core/hex.ts';
import type { Point } from '../core/types.ts';

/* Inquadratura: solo gli esagoni, con lo spazio per le teste delle pedine in alto */
export const VIEW = { x: 14, y: 12, w: VBW - 28, h: VBH - 18 };
/** What the board shows: how much larger than the whole board, and the point in the middle. */
export interface Shot {
  z: number;
  x: number;
  y: number;
}
export const WHOLE: Shot = { z: 1, x: VIEW.x + VIEW.w / 2, y: VIEW.y + VIEW.h / 2 };
const READABLE = 0.7; // pixel per unità della plancia: sotto, i numeri sulle pedine non si leggono
const NEAR = 0.95; // quanti se ne vogliono da vicino

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Where to look to read a blow, or null if the board is already large enough. The target stays under the finger, unless
    the others would end up out of view. `scale`: pixels for each unit of the whole board; `now`: what is shown. */
export function closeUp(scale: number, now: Shot, target: Point, others: Point[]): Shot | null {
  if (scale >= READABLE) return null;
  const all = [target, ...others],
    xs = all.map(p => p.x),
    ys = all.map(p => p.y);
  // attorno agli esagoni c'è posto per le teste delle pedine, in alto, e per il numero dei danni, di lato
  const left = Math.max(VIEW.x, Math.min(...xs) - HW - 20),
    right = Math.min(VIEW.x + VIEW.w, Math.max(...xs) + HW + 20),
    top = Math.max(VIEW.y, Math.min(...ys) - HH - 25),
    bottom = Math.min(VIEW.y + VIEW.h, Math.max(...ys) + HH + 10);
  const z = Math.min(NEAR / scale, VIEW.w / (right - left), VIEW.h / (bottom - top), 3);
  if (z < 1.2) return null; // chi tira da lontano: si vedrebbe quasi uguale
  const w = VIEW.w / z,
    h = VIEW.h / z,
    k = now.z / z,
    // il bersaglio resta dov'è sullo schermo, finché gli altri ci stanno e non si esce dalla plancia
    x = clamp(target.x - (target.x - now.x) * k, right - w / 2, left + w / 2),
    y = clamp(target.y - (target.y - now.y) * k, bottom - h / 2, top + h / 2);
  return {
    z,
    x: clamp(x, VIEW.x + w / 2, VIEW.x + VIEW.w - w / 2),
    y: clamp(y, VIEW.y + h / 2, VIEW.y + VIEW.h - h / 2)
  };
}
