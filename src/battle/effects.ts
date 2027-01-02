/* Layered effects (Kenney Particle Pack, already tinted by tools/build-fx.py). */
import { FL } from '../core/hex.ts';
import type { CreatureId, FxKind } from '../core/types.ts';
import { vfxUrl } from '../shared/assets.ts';

/** With reduced motion only the first layer is drawn. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Sprite, side, animation, delay in s, dx, dy, on the ground (flattened like the hexes). */
type Layer = [sprite: string, side: number, anim: string, wait: number, dx?: number, dy?: number, ground?: number];
export interface Effect {
  kind: FxKind;
  x: number;
  y: number;
  t0: number;
}
type ShotKind = 'freccia' | 'palla' | 'piombo' | 'bomba';
export interface Shot {
  shot: ShotKind;
  x: number;
  y: number;
  dx: number;
  dy: number;
  t0: number;
  /** Time in the air, in ms. */
  flight: number;
}
const SHOTS: Partial<Record<CreatureId, ShotKind>> = { torre: 'palla', fuciliere: 'piombo', bombarda: 'bomba' };
export const shotOf = (cre: CreatureId): ShotKind => SHOTS[cre] ?? 'freccia';

export const VFX: Record<FxKind, Layer[]> = {
  rosso: [
    ['fuoco-alone', 150, 'glow', 0, 0, 14, 1],
    ['fuoco-colonna', 120, 'grow', 0.04, 0, -26],
    ['fuoco-scoppio', 130, 'burst', 0.08],
    ['fuoco-fiamma', 60, 'rise', 0.2, -22, 0],
    ['fuoco-fiamma', 74, 'rise', 0.28, 4, -8],
    ['fuoco-fiamma', 56, 'rise', 0.36, 24, 2]
  ],
  azzurro: [
    ['onda-anello', 150, 'ring', 0, 0, 14, 1],
    ['onda-anello', 150, 'ring', 0.2, 0, 14, 1],
    ['onda-vortice', 110, 'spin', 0.02],
    ['onda-cresta', 104, 'rise', 0.1, 0, 4],
    ['onda-gocce', 110, 'burst', 0.2, 0, -14]
  ],
  nero: [
    ['ombra-fumo', 130, 'glow', 0],
    ['ombra-vortice', 150, 'implode', 0.04],
    ['ombra-spirale', 120, 'implode', 0.2],
    ['ombra-lampo', 110, 'burst', 0.55]
  ],
  verde: [
    ['radice-cerchio', 150, 'ring', 0, 0, 14, 1],
    ['radice-terra', 110, 'burst', 0.04, 0, 8],
    ['radice-viticcio', 100, 'grow', 0.08, -24, -6],
    ['radice-viticcio', 124, 'grow', 0.16, 0, -16],
    ['radice-viticcio', 96, 'grow', 0.24, 24, -4]
  ],
  cura: [
    ['cura-alone', 130, 'glow', 0, 0, 14, 1],
    ['cura-raggio', 130, 'grow', 0.04, 0, -26],
    ['cura-cuore', 46, 'rise', 0.15, -18, 0],
    ['cura-cuore', 60, 'rise', 0.28, 4, -8],
    ['cura-cuore', 40, 'rise', 0.42, 22, 2]
  ],
  ruggito: [
    ['scudo-cupola', 150, 'ring', 0, 0, 14, 1],
    ['scudo-cupola', 150, 'ring', 0.2, 0, 14, 1]
  ],
  terremoto: [
    ['scudo-cupola', 300, 'ring', 0, 0, 14, 1],
    ['radice-terra', 150, 'burst', 0, 0, 8],
    ['ko-fumo', 110, 'burst', 0.05, -62, 10],
    ['ko-fumo', 110, 'burst', 0.05, 62, 10],
    ['ko-fumo', 90, 'burst', 0.12, 0, 34]
  ],
  scudo: [
    ['scudo-rune', 150, 'spin', 0, 0, 14, 1],
    ['scudo-cupola', 120, 'glow', 0.06],
    ['scudo-stella', 100, 'burst', 0.3]
  ],
  ko: [
    ['ko-fumo', 120, 'burst', 0.05],
    ['ko-fumo', 80, 'rise', 0.2, 0, -6]
  ],
  colpo: [
    ['colpo-lampo', 100, 'burst', 0],
    ['colpo-fendente', 96, 'slash', 0]
  ]
};
export const FX_MS = 1300;

/** The smoke and the flash at the mouth of the gun, and what happens where the ball lands. */
const MUZZLE: Partial<Record<ShotKind, Layer[]>> = {
  piombo: [
    ['colpo-lampo', 54, 'burst', 0, 30, 0],
    ['ko-fumo', 50, 'rise', 0.05, 34, -2]
  ],
  bomba: [
    ['colpo-lampo', 84, 'burst', 0, 34, -8],
    ['ko-fumo', 84, 'rise', 0.04, 34, -10],
    ['ko-fumo', 64, 'burst', 0.1, 46, -12]
  ]
};
const LANDING: Partial<Record<ShotKind, Layer[]>> = {
  piombo: [['colpo-lampo', 64, 'burst', 0]],
  bomba: [
    ['fuoco-scoppio', 190, 'burst', 0],
    ['scudo-cupola', 290, 'ring', 0, 0, 14, 1],
    ['ko-fumo', 130, 'burst', 0.08, -34, 4],
    ['ko-fumo', 130, 'burst', 0.08, 34, 4],
    ['ko-fumo', 100, 'rise', 0.16, 0, -12]
  ]
};
const BALL: Record<ShotKind, string> = {
  freccia:
    '<path d="M-22 0 H14" stroke="#5a3a12" stroke-width="4"/><path d="M12 -7 L26 0 L12 7 Z" fill="#dfe6ea" stroke="#2a2118" stroke-width="2"/><path d="M-22 0 l-7 -6 M-22 0 l-7 6 M-16 0 l-7 -6 M-16 0 l-7 6" stroke="#f6ecd4" stroke-width="2.5"/>',
  palla:
    '<circle r="6" fill="#2d2d2d" stroke="#f6ecd4" stroke-width="2"/><path d="M-10 0 H-30" stroke="#f6ecd4" stroke-width="3" opacity=".7"/>',
  piombo:
    '<path d="M0 -4 L-64 0 L0 4 Z" fill="#ffd98a" opacity=".85"/><circle r="5.5" fill="#3a3a40" stroke="#fff4d0" stroke-width="2"/>',
  bomba:
    '<circle r="13" fill="#26262b" stroke="#f6ecd4" stroke-width="2.5"/><circle cx="-4" cy="-5" r="3.5" fill="#8b8b96"/><path d="M7 -11 q5 -8 11 -6" fill="none" stroke="#c9a86a" stroke-width="3"/><circle cx="18" cy="-17" r="5" fill="#ffb02e" stroke="#fff4d0" stroke-width="2"/>'
};
const layersSvg = (layers: Layer[], delay: number): string =>
  layers
    .map(
      ([name, s, anim, wait, dx = 0, dy = 0, ground]) =>
        `<g transform="translate(${dx} ${dy})${ground ? ` scale(1 ${FL})` : ''}"><image class="v-${anim}" href="${vfxUrl(name)}" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" style="animation-delay:${(wait + delay).toFixed(2)}s"/></g>`
    )
    .join('');
const place = (x: number, y: number) => `transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"`;
function shotSvg({ shot, x, y, dx, dy, t0, flight }: Shot, t: number): string {
  const delay = (t0 - t) / 1000,
    lag = calm.matches ? 0 : flight / 1000, // senza la palla in volo, lo scoppio è subito
    landing = LANDING[shot] ?? [],
    lands = `<g class="fx" ${place(x + dx, y + dy - 12)}>${layersSvg(calm.matches ? landing.slice(0, 1) : landing, delay + lag)}</g>`;
  if (calm.matches) return lands;
  const lob = shot === 'bomba',
    time = `animation-duration:${flight}ms;animation-delay:${delay.toFixed(2)}s`,
    angle = (Math.atan2(dy, dx) * 180) / Math.PI,
    // il fumo esce dalla parte in cui si spara: le immagini vanno solo a destra o a sinistra
    muzzle = `<g class="fx" ${place(x, y - 16)}><g transform="scale(${dx < 0 ? -1 : 1} 1)">${layersSvg(MUZZLE[shot] ?? [], delay)}</g></g>`,
    ball = lob
      ? `<ellipse cy="26" rx="13" ry="6" fill="#000" opacity=".35"/><g class="lob" style="${time}">${BALL[shot]}</g>`
      : `<g transform="rotate(${angle.toFixed(1)})">${BALL[shot]}</g>`;
  return `${muzzle}<g ${place(x, y - 16)}><g class="shot" data-shot="${shot}" style="--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;${time}">${ball}</g></g>${lands}`;
}
export function fxSvg(f: Effect | Shot, t: number): string {
  if ('shot' in f) return shotSvg(f, t);
  const layers = calm.matches ? VFX[f.kind].slice(0, 1) : VFX[f.kind]; // con meno movimento: un solo alone
  return `<g class="fx" data-fx="${f.kind}" ${place(f.x, f.y - 12)}>${layersSvg(layers, (f.t0 - t) / 1000)}</g>`;
}
