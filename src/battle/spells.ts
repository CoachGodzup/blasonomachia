/* ---------- Magie: bersagli, scelta e pulsanti della squadra di turno ---------- */
import { T, fill } from '../i18n/index.ts';
import * as G from '../core/rules.ts';
import { MANA_MAX, SPELLS, activeUnit, lineCells, magie, spellText, unitAt } from '../core/rules.ts';
import type { Hex, KnownSpell, SpellSpec, SpellTarget, Tincture, Unit } from '../core/types.ts';
import { vfxUrl } from '../shared/assets.ts';
import { $ } from '../shared/dom.ts';
import { LOOKS, SHIELD_PATH } from '../shared/heraldry.ts';
import { details, infoButton, type Info } from './info.ts';
import { S, ui, mine, paint, seat } from './state.ts';

const SPELL_ICON: Record<Tincture, string> = {
  oro: 'scudo-cupola',
  argento: 'cura-cuore',
  rosso: 'fuoco-colonna',
  azzurro: 'onda-cresta',
  nero: 'ombra-vortice',
  verde: 'radice-viticcio'
};

export const pips = (n: number) =>
  `<span class="pips" role="img" aria-label="${fill(T.battle.manaLeft, { n, max: MANA_MAX })}">${Array.from({ length: MANA_MAX }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;

/* Dove cadrebbe la magia scelta, secondo il puntatore */
export function dirOf(st: Hex, q: number, r: number): number {
  for (let d = 0; d < 6; d++) {
    const c = lineCells(st.q, st.r, d, 2)[1];
    if (c && c[0] === q && c[1] === r) return d;
  }
  return -1;
}
/* Chi può essere bersaglio della magia scelta in (q, r), da parte di act */
export function spellTargetAt(act: Unit, q: number, r: number): SpellTarget | null {
  if (!ui.spell) return null;
  const sp: SpellSpec = SPELLS[ui.spell.bg],
    other = unitAt(q, r);
  if (sp.kind === 'zona') return { q, r };
  if (sp.kind === 'amico') return other && other.side === act.side && !other.tower ? { q, r } : null;
  if (sp.kind === 'nemico') return other && other.side !== act.side && !other.tower ? { q, r } : null;
  const st = ui.spell.start,
    dir = st ? dirOf(st, q, r) : -1;
  return st && dir >= 0 ? { ...st, dir } : null;
}
export function spellAim(): SpellTarget | null {
  const act = activeUnit();
  if (!ui.spell || !act || !ui.hover) return null;
  return spellTargetAt(act, ...ui.hover);
}

/* Le forze tra cui scegliere, per chi ne ha più di una: quelle che il mana non paga sono spente */
function strengthPicker({ bg, forza: max }: KnownSpell): string {
  if (max < 2) return '';
  const button = (n: number) =>
    `<button type="button" class="chunk" data-forza="${n}" data-of="${bg}" aria-pressed="${ui.spell?.bg === bg && ui.spell.forza === n}"${n > S.mana[seat()] ? ' disabled' : ''}>${n}</button>`;
  return `<span class="forze" role="group" aria-label="${fill(T.battle.strengthOf, { spell: T.spells[bg].name })}">${T.battle.strength}${Array.from({ length: max }, (_, i) => button(i + 1)).join('')}</span>`;
}
/* Perché questa magia ora non si può lanciare ('' se si può) */
export function spellWhy(): string {
  const side = seat(),
    mana = S.mana[side],
    act = activeUnit()?.side === side ? activeUnit() : null;
  const W = T.battle.why;
  return S.over ? W.over : !mine() ? W.wait : mana < 1 ? W.noMana : !act ? W.noUnit : act.attacked ? W.acted : '';
}
/* La forza scelta, se la magia è in mano; se no la più alta che il mana paga */
const strengthOf = (m: KnownSpell) =>
  ui.spell?.bg === m.bg ? ui.spell.forza : G.bestStrength(seat(), m.bg) || m.forza;
export const spellInfo = (m: KnownSpell): Info => ({
  title: T.spells[m.bg].name,
  lines: [spellText(m.bg, strengthOf(m)) + '.']
});
function spellButton(m: KnownSpell): string {
  const armed = ui.spell?.bg === m.bg,
    forza = strengthOf(m),
    why = spellWhy();
  const ready = armed || !why,
    dark = m.bg === 'argento' || m.bg === 'oro';
  return `<div class="card spell-card${armed ? ' armed' : ''}"><button type="button" class="spell${armed ? ' armed' : ''}${ready ? ' ready' : ''}" data-spell="${m.bg}" aria-pressed="${armed}" aria-disabled="${!ready}">
    <svg class="crest" viewBox="30 12 240 342" aria-hidden="true"><path d="${SHIELD_PATH}" fill="${LOOKS[m.bg].hex}" stroke="#8d6414" stroke-width="16" stroke-linejoin="round"/><image href="${vfxUrl(SPELL_ICON[m.bg])}" x="50" y="50" width="200" height="200"${dark ? ' style="filter:brightness(0) opacity(.6)"' : ''}/></svg>
    <span class="cost" aria-label="${fill(T.battle.manaCost, { n: forza })}">${forza}</span><span class="spell-txt">${T.spells[m.bg].name}</span></button>${infoButton(m.bg, T.spells[m.bg].name)}${strengthPicker(m)}${details(m.bg, spellInfo(m))}</div>`;
}
/* Ridisegnando le magie, o spostandole nell'altra colonna, il browser toglie il fuoco al pulsante: chi gioca da tastiera
   lo ritrova sullo stesso, o sulla prima magia se l'altra squadra non ha quella */
export function keepSpellFocus(): () => void {
  const box = $('spells'),
    el = document.activeElement;
  if (!(el instanceof HTMLElement) || !box.contains(el)) return () => {};
  const { spell, info, forza, of } = el.dataset,
    same = spell
      ? `[data-spell="${spell}"]`
      : info
        ? `[data-info="${info}"]`
        : `[data-forza="${forza}"][data-of="${of}"]:enabled`;
  return () => {
    if (el.isConnected && document.activeElement === el) return;
    (box.querySelector<HTMLElement>(same) ?? box.querySelector<HTMLElement>('[data-spell]'))?.focus({
      preventScroll: true
    });
  };
}
export function renderSpells() {
  const side = seat(),
    box = $('spells'),
    mana = S.mana[side];
  paint(
    box,
    `<div class="manabar" title="${fill(T.battle.manaHelp, { max: MANA_MAX })}">${T.battle.mana}${pips(mana)}</div><div class="spell-row">${magie(side).map(spellButton).join('')}</div>`
  );
}
