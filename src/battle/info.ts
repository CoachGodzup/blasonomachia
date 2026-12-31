/* Pezzi condivisi delle schede di dettaglio: il pulsante "i" e le righe che si aprono.
   Modulo a sé perché spells.ts e preview.ts ne hanno bisogno entrambi senza importarsi a vicenda. */
import { T, fill } from '../i18n/index.ts';
import type { Side, Tincture } from '../core/types.ts';
import { esc } from '../shared/dom.ts';
import { ui } from './state.ts';

export interface Info {
  title: string;
  lines: string[];
}
export const infoButton = (key: Side | Tincture, name: string) =>
  `<button type="button" class="info" data-info="${key}" aria-expanded="${ui.info === key}" aria-label="${fill(T.battle.detailsOf, { name: esc(name) })}" title="${T.page.details}"><span>i</span></button>`;
export const infoHtml = ({ lines }: Info) => lines.map(l => `<p>${l}</p>`).join('');
export const details = (key: Side | Tincture, info: Info) =>
  ui.info === key ? `<div class="details">${infoHtml(info)}</div>` : '';
