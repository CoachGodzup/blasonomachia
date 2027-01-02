/* Rocks, trees, terrain and small details of the board. */
import OBJECTS from '../../assets/kenney/scenery-campioni.json';
import TERRAINS from '../../assets/kenney/scenery.json';
import tempio from '../../assets/araldica/tempio.svg';
import torre from '../../assets/araldica/torre.svg';
import abete from '../../assets/araldica/abete.svg';

export interface Sprite {
  w: number;
  h: number;
  src: string;
}
/* Buildings and trees come from coats of arms; the size is in board units, before the scale of each use. */
const HERALDIC: Record<string, Sprite> = {
  tempio: { w: 104, h: 82, src: tempio },
  vedetta: { w: 56, h: 100, src: torre },
  abete: { w: 22, h: 37, src: abete }
};
export const SPRITES: Record<string, Sprite> = { ...TERRAINS, ...OBJECTS, ...HERALDIC };
/** Sprite, position and scale. */
export type Prop = [name: string, x: number, y: number, scale: number];
/** Trees and the like: bigger than the rocks. */
export const TREES: Record<string, number> = { abete: 1.9, cactus: 1.9, cristallo: 1.7 };

const CRACKS = 'M-34 -6 L-18 -2 L-8 -12 L6 -4 L20 -10 L34 -2 M-18 -2 L-14 12 L2 20 M6 -4 L10 10 L24 14 M-8 -12 L-4 -24';
const BRIDGE =
  '<path d="M-38 -11 L38 -11 L38 13 L-38 13 Z" fill="#8a5a34" stroke="#4a2c16" stroke-width="2"/><path d="M-28 -11V13M-18 -11V13M-8 -11V13M2 -11V13M12 -11V13M22 -11V13M31 -11V13" stroke="#5f3b1f" stroke-width="2"/><path d="M-38 -13H38M-38 14H38" stroke="#c08a55" stroke-width="5" stroke-linecap="round"/>';
export const DECOR: Record<string, (petal?: string) => string> = {
  ponte: () => BRIDGE,
  ponteObliquo: () => `<g transform="rotate(-48)">${BRIDGE}</g>`,
  guado: () =>
    '<g fill="#a9a79c" stroke="#77756b" stroke-width="1.2"><ellipse cx="-24" cy="-4" rx="10" ry="6"/><ellipse cx="-2" cy="6" rx="11" ry="6.5"/><ellipse cx="22" cy="-3" rx="10" ry="6"/><ellipse cx="2" cy="-14" rx="7" ry="4.5"/></g>',
  crepe: () =>
    `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${CRACKS}" stroke="#8c2a0c" stroke-width="8"/><path d="${CRACKS}" stroke="#ffb02e" stroke-width="3"/></g>`,
  onde: () =>
    '<path d="M-14 0 q4 -4 8 0 t8 0 M0 7 q4 -4 8 0 t8 0" fill="none" stroke="#d6ecf7" stroke-width="2" stroke-linecap="round" opacity=".75"/>',
  bolle: () =>
    '<g fill="#ffd23f" stroke="#8c2a0c" stroke-width="1.6"><circle cx="-10" cy="2" r="5"/><circle cx="6" cy="-5" r="3.2"/><circle cx="11" cy="7" r="2.4"/></g><path d="M-22 -8 q6 5 12 0 t12 2 M-14 12 q7 -5 13 0" fill="none" stroke="#ffb02e" stroke-width="3" stroke-linecap="round"/>',
  ninfee: () =>
    '<g fill="#5f9a5a" stroke="#3d6b41" stroke-width="1"><path d="M-6 1 L-15 -2 A9 5.4 0 1 0 -14 4 Z"/><path d="M9 5 L3 2 A7 4.2 0 1 0 4 8 Z"/></g><circle cx="-9" cy="-2" r="2.6" fill="#f7d3dc"/>',
  canne: () =>
    '<path d="M-8 6 V-9 M-2 6 V-14 M4 6 V-8 M9 6 V-11" stroke="#55753f" stroke-width="2.2" stroke-linecap="round"/><path d="M-2 -14 V-9 M9 -11 V-6" stroke="#7a5230" stroke-width="4.4" stroke-linecap="round"/>',
  sterpi: () =>
    '<path d="M0 5 Q-2 -2 -10 -6 M0 5 Q1 -4 -2 -11 M0 5 Q3 -2 10 -7 M-5 -2 L-10 0 M5 -2 L9 1" fill="none" stroke="#6e3f36" stroke-width="2.2" stroke-linecap="round"/>',
  ciuffo: () =>
    '<path d="M-7 4 Q-7 -3 -11 -7 M-3 4 Q-3 -6 -4 -11 M1 4 Q2 -4 6 -9 M4 4 Q6 0 11 -3" fill="none" stroke="#4f7449" stroke-width="2.4" stroke-linecap="round"/>',
  fiori: p =>
    `<path d="M-8 5 V-2 M3 7 V-1 M10 2 V-4" stroke="#4f7449" stroke-width="2" stroke-linecap="round"/><g fill="${p}" stroke="#5b4a2a" stroke-width=".8"><circle cx="-8" cy="-4" r="3.6"/><circle cx="3" cy="-3" r="4"/><circle cx="10" cy="-6" r="3.2"/></g>`,
  macerie: () =>
    '<g stroke="#585858" stroke-width="1.2" stroke-linejoin="round"><path d="M-30 4 l9 -5 l9 5 l-9 5 Z M14 -14 l8 -4 l8 4 l-8 4 Z M10 14 l9 -5 l9 5 l-9 5 Z M-14 -15 l6 -3 l6 3 l-6 3 Z" fill="#f2f2f2"/><path d="M-30 4 v6 l9 5 v-6 Z M14 -14 v5 l8 4 v-5 Z M10 14 v6 l9 5 v-6 Z M-14 -15 v4 l6 3 v-4 Z" fill="#9a9a9a"/><path d="M-12 4 v6 l-9 5 v-6 Z M30 -14 v5 l-8 4 v-5 Z M28 14 v6 l-9 5 v-6 Z M-2 -15 v4 l-6 3 v-4 Z" fill="#cfcfcf"/></g>',
  sassi: () =>
    '<g fill="#a9a79c" stroke="#77756b" stroke-width="1.2"><ellipse cx="-5" cy="2" rx="6" ry="3.8"/><ellipse cx="5" cy="4" rx="4" ry="2.6"/></g>'
};

export const shadeHex = (hex: string, f: number) =>
  '#' +
  hex
    .slice(1)
    .match(/../g)!
    .map(x =>
      Math.round(parseInt(x, 16) * f)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');

export const propSvg = ([name, x, y, s]: Prop) =>
  `<use href="#sc-${name}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})"/>`;
