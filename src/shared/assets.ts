/* Addresses of the images and sounds, resolved by Vite at build time: a missing file is an error, not a broken image. */
import type { CreatureId, Tincture } from '../core/types.ts';

const TOKENS = import.meta.glob<string>('../../assets/tokens/*.png', { eager: true, query: '?url', import: 'default' });
const TOKENS_HD = import.meta.glob<string>('../../assets/tokens-hd/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});
/* The same figures as vectors, for the large shield of the editor */
const TOKENS_SVG = import.meta.glob<string>('../../assets/tokens-svg/*.svg', {
  eager: true,
  query: '?url',
  import: 'default'
});
const BADGES = import.meta.glob<string>('../../assets/insegne/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});
const VFX = import.meta.glob<string>('../../assets/kenney/vfx/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});
const EFFECTS = import.meta.glob<string>('../../assets/effetti/*.svg', {
  eager: true,
  query: '?url',
  import: 'default'
});
const AUDIO = import.meta.glob<string>('../../assets/audio/*.{mp3,ogg}', {
  eager: true,
  query: '?url',
  import: 'default'
});

function find(files: Record<string, string>, path: string): string {
  const found = files[`../../assets/${path}`];
  if (!found) throw new Error(`missing asset ${path}`);
  return found;
}

/** Drawings: the creatures and the giantess. */
export type Drawing = CreatureId | 'gigante-femmina';
/** `nat` is the figure in its natural colours. */
export type TokenTint = Tincture | 'nat';

export const tokenUrl = (drawing: Drawing, tint: TokenTint | null): string =>
  find(TOKENS, `tokens/${drawing}-${tint || 'nat'}.png`);
export const tokenHdUrl = (drawing: Drawing, tint: TokenTint | null): string =>
  find(TOKENS_HD, `tokens-hd/${drawing}-${tint || 'nat'}.png`);
export const tokenSvgUrl = (drawing: Drawing, tint: TokenTint | null): string =>
  find(TOKENS_SVG, `tokens-svg/${drawing}-${tint || 'nat'}.svg`);
export const badgeUrl = (name: string): string => find(BADGES, `insegne/${name}.png`);
export const vfxUrl = (name: string): string => find(VFX, `kenney/vfx/${name}.png`);
export const effectUrl = (name: string): string => find(EFFECTS, `effetti/${name}.svg`);
export const audioUrl = (file: string): string => find(AUDIO, `audio/${file}`);
