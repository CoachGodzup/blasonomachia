/* The little shield of a spell: its colour and its drawing. The battle uses it for the spells, the editor for the sparks. */
import type { Tincture } from '../core/types.ts';
import { vfxUrl } from './assets.ts';
import { LOOKS, SHIELD_PATH } from './heraldry.ts';

const SPELL_ICON: Record<Tincture, string> = {
  oro: 'scudo-cupola',
  argento: 'cura-cuore',
  rosso: 'fuoco-colonna',
  azzurro: 'onda-cresta',
  nero: 'ombra-vortice',
  verde: 'radice-viticcio'
};
export function spellCrest(bg: Tincture): string {
  const dark = bg === 'argento' || bg === 'oro';
  return `<svg class="crest" viewBox="30 12 240 342" aria-hidden="true"><path d="${SHIELD_PATH}" fill="${LOOKS[bg].hex}" stroke="#8d6414" stroke-width="16" stroke-linejoin="round"/><image href="${vfxUrl(SPELL_ICON[bg])}" x="50" y="50" width="200" height="200"${dark ? ' style="filter:brightness(0) opacity(.6)"' : ''}/></svg>`;
}
