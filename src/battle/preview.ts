/* ---------- Anteprima, suggerimenti, schede e dettaglio aperto ---------- */
import { T, fill, plural } from '../i18n/index.ts';
import * as G from '../core/rules.ts';
import {
  CREATURES,
  SPELLS,
  activeUnit,
  hexCenter,
  key,
  magie,
  outcome,
  reachable,
  sideOf,
  spellCells,
  targetsOf,
  towerOf,
  unitAt,
  unitStatus,
  type UnitStatus
} from '../core/rules.ts';
import type { Flung, Hex, Outcome, Shove, Side, Step, Unit } from '../core/types.ts';
import { $, esc, paint } from '../shared/dom.ts';
import { icon, type IconName } from '../shared/icons.ts';
import { SKULL, backdrop, barSvg, label, portrait, tokenUse } from './board.ts';
import { lookAway } from './camera.ts';
import { hexVerts, pts } from './hexes.ts';
import { details, infoButton, infoHtml, type Info } from './info.ts';
import { spellAim, spellInfo, spellWhy } from './spells.ts';
import { S, duo, mine, nameOf, seat, siteNote, teamOf, ui, type Aim } from './state.ts';

const noteSvg = (x: number, y: number, text: string, col: string) =>
  `<text x="${x}" y="${y}" font-size="16" font-weight="700" fill="${col}" stroke="#160f08" stroke-width="3.5" paint-order="stroke">${text}</text>`;
const onUnit = (u: Unit, svg: string) => {
  const c = hexCenter(u.q, u.r);
  return `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})">${svg}</g>`;
};
const noteOn = (u: Unit, text: string, col: string) => onUnit(u, noteSvg(29, 30, text, col));
/** Health each unit is about to lose, by id: drawn on its bar and written on its card. */
type Losses = Map<Unit, number>;
const lose = (list: Losses, u: Unit, n: number) => list.set(u, Math.min(u.hp, (list.get(u) || 0) + n));
const lossSvg = (u: Unit, n: number): string => {
  const left = u.hp - n,
    much = noteSvg(u.tower ? 21 : 29, 30, `−${n}`, '#ffd9cf');
  return onUnit(
    u,
    u.tower
      ? `<circle class="change" cy="24" r="17"/>${label(left > 0 ? u.hp : SKULL)}${much}`
      : barSvg(u, u.hp, left, left > 0 ? u.hp : SKULL) + much
  );
};
/** The arrow of a push, from whoever gives it, with the pushed unit where it would land. */
function pushSvg(from: Hex, def: Unit, o: Shove): string {
  if (!o.land && !o.rock && !o.crash) return '';
  const d = hexCenter(def.q, def.r),
    a = hexCenter(from.q, from.r),
    e = o.land ? hexCenter(o.land.q, o.land.r) : { x: d.x + (d.x - a.x) * 0.45, y: d.y + (d.y - a.y) * 0.45 },
    path = `M${d.x.toFixed(1)} ${d.y.toFixed(1)} L${e.x.toFixed(1)} ${e.y.toFixed(1)}`,
    ghost =
      o.land && !o.drown && !o.fall
        ? `<g transform="translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})" opacity=".55">${tokenUse(def)}</g>`
        : '';
  return `${ghost}<path d="${path}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="${path}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/>`;
}
const flungSvg = (at: Hex, flung: Flung[]) => flung.map(f => pushSvg(at, f.foe, f.o)).join('');
/** What the neighbours of a blow lose: the unit bumped into, the blast of the chief, whoever is thrown back. */
function loseAround({ crash, near, blast, flung }: Pick<Outcome, 'crash' | 'near' | 'blast' | 'flung'>, list: Losses) {
  // urto e scoppio possono cadere sulla stessa pedina: scudo e scintilla d'oro ne parano uno solo
  const around: Losses = new Map(),
    add = (u: Unit, n: number) => around.set(u, (around.get(u) || 0) + n);
  if (crash) add(crash, G.URTO);
  for (const e of near) add(e, blast);
  for (const { foe, o: p } of flung) {
    if (p.fall || p.drown) lose(list, foe, foe.hp);
    else if (p.rock || p.crash) add(foe, p.bump);
    if (p.crash) add(p.crash, G.URTO);
  }
  for (const [u, n] of around) lose(list, u, G.softened(u, n));
}
function hitSvg(att: Unit, def: Unit, o: Outcome, list: Losses): string {
  loseAround(o, list);
  lose(list, def, o.kill ? def.hp : o.lost);
  if (o.ret) lose(list, att, o.ret);
  return pushSvg(att, def, o) + flungSvg(def, o.flung);
}
/* Puntando un esagono libero: chi potresti colpire da lì, e con che effetto */
function fromThere<T>(act: Unit, step: Step, fn: () => T): T {
  const was = { q: act.q, r: act.r, moved: act.moved };
  Object.assign(act, { q: step.q, r: step.r, moved: act.moved + step.d });
  try {
    return fn();
  } finally {
    Object.assign(act, was);
  }
}
/** The earthquake the giant would make by ending its move on `step`. */
export const quakeFrom = (act: Unit, step: Step): G.QuakeBlow[] => fromThere(act, step, () => G.quakeBlows(act));
const ringSvg = (step: Hex): string =>
  G.neighbors(step.q, step.r)
    .filter(([q, r]) => G.inBoard(q, r))
    .map(
      ([q, r]) =>
        `<polygon points="${pts(hexVerts(hexCenter(q, r)))}" fill="rgba(240,110,50,.3)" stroke="#ffd9bd" stroke-width="2" stroke-dasharray="5 3"/>`
    )
    .join('');
function aim(): Aim {
  // che cosa c'è sotto il puntatore
  const act = activeUnit(),
    none: Aim = {};
  if (!act || !mine()) return none;
  // il gigante accanto ai nemici li scuote anche restando dov'è
  const still: Aim = G.quakeBlows(act).length ? { act, step: { q: act.q, r: act.r, d: 0 } } : none;
  if (!ui.hover) return still;
  const foe = unitAt(...ui.hover);
  if (foe && targetsOf(act).includes(foe)) return { act, foe, o: outcome(act, foe) };
  const step = reachable(act).get(key(...ui.hover));
  if (step && step.d) return { act, step };
  const [q, r] = ui.hover,
    at = G.aimsOf(act).find(a => a.q === q && a.r === r);
  return at ? { act, aim: at } : still;
}
function spellPreview(losses: Losses): string {
  const tgt = spellAim(),
    side = S.turn;
  if (!ui.spell || !tgt) return '';
  const { bg, forza } = ui.spell,
    i = forza - 1,
    cells = spellCells(bg, forza, tgt);
  const inside = (list: Unit[]) => list.filter(u => u.hp > 0 && cells.some(([q, r]) => q === u.q && r === u.r)),
    foes = [...G.alive(sideOf(side)), towerOf(sideOf(side))],
    mates = [...G.alive(side), towerOf(side)];
  if (bg === 'rosso') {
    for (const u of inside(foes)) lose(losses, u, G.softened(u, SPELLS.rosso.danno[i]));
    return '';
  }
  if (bg === 'nero') {
    const foe = unitAt(tgt.q, tgt.r)!;
    lose(losses, foe, G.softened(foe, SPELLS.nero.danno[i]));
    return '';
  }
  if (bg === 'argento')
    return inside(mates.filter(u => !u.tower))
      .map(u => {
        const n = Math.min(
          u === unitAt(tgt.q, tgt.r) ? SPELLS.argento.cura[i] : SPELLS.argento.vicini[i],
          u.maxHp - u.hp
        );
        return n ? onUnit(u, barSvg(u, u.hp, u.hp + n)) + noteOn(u, `+${n}`, '#b6ffc5') : '';
      })
      .join('');
  if (bg === 'oro')
    return inside(mates)
      .map(u => noteOn(u, T.battle.shelter, '#ffe08a'))
      .join('');
  if (bg === 'azzurro')
    return inside(foes.filter(u => !u.tower && !CREATURES[u.cre].fermo))
      .map(u => noteOn(u, '→ ' + SPELLS.azzurro.spinta[i], '#bfe0ff'))
      .join('');
  if (bg === 'verde')
    return inside(foes.filter(u => !u.tower)).length || cells.length
      ? cells
          .map(([q, r]) => {
            const c = hexCenter(q, r);
            return `<g transform="translate(${c.x.toFixed(1)} ${(c.y - 8).toFixed(1)})"><use href="#sc-abete" transform="scale(1.4)" opacity=".7"/></g>`;
          })
          .join('')
      : '';
  return '';
}
/** Draws the preview layer and returns the health each unit is about to lose, for the cards. */
function renderPreview(): Losses {
  const a = ui.show || aim();
  let html = '';
  let losses: Losses = new Map();
  if (a.act && a.foe && a.o)
    html = (CREATURES[a.act.cre].sparpaglia ? ringSvg(a.foe) : '') + hitSvg(a.act, a.foe, a.o, losses);
  else if (a.act && a.aim) {
    const flung = G.scatter(a.act, a.aim);
    loseAround({ crash: null, near: [], blast: 0, flung }, losses);
    html = ringSvg(a.aim) + flungSvg(a.aim, flung);
  } else if (a.act && a.step) {
    const { act, step } = a;
    html = fromThere(act, step, () =>
      targetsOf(act)
        .map(e => {
          // ogni bersaglio è una scelta a sé: di chi compare in più scelte si mostra la perdita più grande
          const one: Losses = new Map(),
            svg = hitSvg(act, e, { ...outcome(act, e), ret: 0, flung: [] }, one);
          for (const [u, n] of one) losses.set(u, Math.max(n, losses.get(u) || 0));
          return svg;
        })
        .join('')
    );
    if (G.quake(act))
      html +=
        ringSvg(step) +
        fromThere(act, step, () =>
          G.quakeBlows(act)
            .map(({ foe, o }) => hitSvg(act, foe, o, losses))
            .join('')
        );
  }
  if (ui.spell) {
    losses = new Map();
    html = spellPreview(losses);
  }
  html += [...losses]
    .filter(([, n]) => n > 0)
    .map(([u, n]) => lossSvg(u, n))
    .join('');
  $('board').querySelector('.prevlayer')!.innerHTML = html ? `<g pointer-events="none" fill="none">${html}</g>` : '';
  return losses;
}
/* Il suggerimento si vede quando dice qualcosa che la plancia non mostra; gli altri restano per chi usa un lettore di schermo */
function hintMatters(): boolean {
  if (ui.spell || ui.note || ui.confirm) return true;
  if (mine() && siteNote()) return true; // tempio o torre di guardia: che cosa danno
  if (ui.show?.step || (ui.show || aim()).aim) return true; // il gigante del computer sta per scuotere la terra
  const { act: striker, foe, o } = ui.show || aim();
  if (!o && !(mine() && activeUnit())) return false; // di chi è il turno lo dicono già i cerchi e lo stemma acceso
  if (duo || S.round === 1) return true;
  if (o)
    return !!(
      o.fall ||
      o.drown ||
      o.rock ||
      o.crash ||
      o.near.length ||
      o.flung.length ||
      o.stun ||
      o.mute ||
      o.heal ||
      o.burn ||
      o.root ||
      (striker && foe && G.roarAfter(striker, foe, o).length)
    );
  const act = activeUnit();
  if (!act || !mine()) return false;
  const { step } = aim();
  if (G.quake(act) && !act.moved && !step) return true; // il gigante non attacca: va detto ogni volta
  if (step && quakeFrom(act, step).length) return true;
  if (step || targetsOf(act).length) return false;
  return G.roarTargets(act).some(e => !G.warded(e)) || ![...reachable(act).values()].some(x => x.d); // ruggito, o nessuna mossa
}
/** The name of the unit, when there is only one. */
const only = (list: Unit[]) => (list.length === 1 ? nameOf(list[0]) : '');
function hintText(): string {
  if (S.over) return '';
  const act = activeUnit(),
    a = ui.show || aim();
  if (ui.spell) {
    const { bg, forza, start: st } = ui.spell,
      sp = SPELLS[bg];
    const ask = T.battle.ask[sp.kind === 'linea' ? (st ? 'waveDirection' : 'waveStart') : sp.kind];
    return fill(T.battle.aiming, {
      spell: T.spells[bg].name,
      strength: forza,
      ask
    });
  }
  const note = ui.note && magie(seat()).find(x => x.bg === ui.note);
  if (note) return `<b>${T.spells[note.bg].name}</b>: ${spellWhy()}`;
  if (!duo && S.turn === 'B' && !ui.show) return T.battle.enemyTurn;
  if (a.act && a.foe && a.o) {
    const { o, foe } = a,
      bits = [
        o.fall
          ? T.battle.fallsOff
          : o.drown
            ? T.battle.sinks[o.lava ? 'lava' : 'water']
            : o.kill
              ? T.battle.kills[foe.tower ? 'tower' : 'unit']
              : fill(T.battle.loses, { amount: o.lost })
      ];
    if (o.rock || o.crash)
      bits.push(
        fill(T.battle.hits, {
          into: o.edge
            ? T.battle.wall
            : o.rock
              ? T.battle.rock
              : o.crash!.side === a.act.side && !ui.show
                ? fill(T.battle.friend, { unit: nameOf(o.crash!) })
                : nameOf(o.crash!)
        })
      );
    else if (o.land && !o.drown && !o.fall) bits.push(T.battle.pushed);
    if (o.near.length) bits.push(plural(T.battle.blast, o.near.length, { damage: o.blast, who: only(o.near) }));
    if (o.flung.length) bits.push(plural(T.battle.scatters, o.flung.length, { who: only(o.flung.map(f => f.foe)) }));
    if (o.burn) bits.push(T.battle.burns);
    if (o.root) bits.push(T.battle.roots);
    if (o.stun) bits.push(T.battle.petrifies);
    if (o.mute) bits.push(T.battle.silences);
    const pinned = G.roarAfter(a.act, foe, o);
    if (pinned.length) bits.push(plural(T.battle.roar, pinned.length, { who: only(pinned) }));
    if (o.ret) bits.push(fill(T.battle.answers, { damage: o.ret }));
    if (o.heal) bits.push(fill(T.battle.recovers, { amount: o.heal }));
    return `${ui.show ? `${fill(T.battle.attacker, { unit: nameOf(a.act) })} ` : ''}${nameOf(foe)}: ${bits.join(', ')}${ui.confirm ? T.battle.tapAgain : ''}`;
  }
  if (a.act && a.aim) {
    const flung = G.scatter(a.act, a.aim),
      text = plural(T.battle.blastAt, flung.length, { who: only(flung.map(f => f.foe)) });
    return (ui.show ? `${nameOf(a.act)}: ` : '') + text + (ui.confirm ? T.battle.tapAgain : '');
  }
  if (a.act && a.step) {
    const blows = quakeFrom(a.act, a.step),
      text = (words: typeof T.battle.quake) =>
        plural(words, blows.length, { damage: G.quake(a.act!), who: only(blows.map(b => b.foe)) });
    if (ui.show) return `${nameOf(a.act)}: ${text(T.battle.quake)}`;
    const again = ui.confirm ? T.battle.tapAgain : '';
    if (!a.step.d) return text(T.battle.endQuake) + again;
    const n = fromThere(a.act, a.step, () => targetsOf(a.act!).length);
    return `${fill(T.battle.steps, { n: a.step.d })}${n ? plural(T.battle.fromThere, n) : ''}${blows.length ? `. ${text(T.battle.quake)}` : ''}${again}${siteNote()}`;
  }
  if (!act) return siteNote().slice(3) || T.battle.chooseUnit;
  const cowed = G.roarTargets(act).filter(e => !G.warded(e));
  if (cowed.length && !targetsOf(act).length) return plural(T.battle.endRoar, cowed.length, { who: only(cowed) });
  const n = targetsOf(act).length,
    go = [...reachable(act).values()].some(x => x.d);
  if (G.aimsOf(act).length) return go ? fill(T.battle.moveOrAim, { unit: nameOf(act) }) : T.battle.aimAnywhere;
  return (
    (n
      ? go
        ? T.battle.attackOrMove
        : T.battle.attack
      : go
        ? G.quake(act)
          ? fill(T.battle.moveGiant, { damage: G.quake(act) })
          : fill(T.battle.move, { unit: nameOf(act) })
        : T.battle.noMove) + (G.canUndo(act) ? T.battle.canUndo : '')
  );
}
function renderHint() {
  if (!ui.confirm) lookAway(); // colpo dato o lasciato perdere
  const h = $('hintbar'),
    tip = hintText();
  h.className =
    'hint' +
    (hintMatters() ? '' : ' quiet') +
    (ui.spell ? ' spellmode' : !S.over && !duo && S.turn === 'B' ? ' ai' : '');
  const who =
    tip && duo ? `<span class="turno t${teamOf(S.turn)}">${fill(T.battle.team, { n: teamOf(S.turn) })}</span>` : '';
  h.innerHTML = `<div>${who}${tip}</div>`;
  h.style.visibility = tip ? '' : 'hidden';
}
/** What the open *i* explains: a unit, a spell of the side to move, or nothing. */
function openInfo(): Info | null {
  if (ui.info === 'A' || ui.info === 'B') return unitInfo(cardUnit(ui.info).u);
  const spell = magie(seat()).find(m => m.bg === ui.info);
  return spell ? spellInfo(spell) : null;
}
function renderInfo() {
  const panel = $('infoPanel'),
    info = openInfo();
  panel.classList.toggle('open', !!info);
  panel.inert = !info;
  if (!info) return; // chiudendosi tiene il testo, che scivola via con lui
  paint($('infoTitle'), esc(info.title));
  paint($('infoText'), infoHtml(info));
}
/* Le abilità sono scritte «Nome: che cosa fa.», anche due di seguito */
const abilities = (text: string) => text.split(/(?<=\.) (?=[^:.]+:)/).map(l => l.replace(/^([^:.]+):/, '<b>$1</b>:'));
/* Ogni squadra ha la sua scheda: la pedina sotto il puntatore, se no quella che muove o che sta per essere colpita.
   Senza nessuno da mostrare la scheda tiene il posto, nascosta: le magie sotto non si spostano */
function cardUnit(side: Side): { u: Unit; shown: boolean } {
  const of = (u: Unit | null | undefined) => (u?.side === side ? u : null),
    u = of(ui.hover && unitAt(...ui.hover)) || of(activeUnit()) || of(ui.show?.foe);
  return { u: u || G.alive(side)[0] || towerOf(side), shown: !!u };
}
const STATUS_TITLE: Record<UnitStatus, string> = {
  stone: T.battle.stone.title,
  reload: T.battle.reload.title,
  trapped: T.battle.trapped.title,
  rooted: T.battle.rooted
};
function unitInfo(u: Unit): Info {
  const status = unitStatus(u),
    state = status ? STATUS_TITLE[status] : '';
  return {
    title: nameOf(u),
    lines: [
      state && `<b>${state}.</b>`,
      u.aegis ? `<b>${fill(T.battle.shielded, { n: u.aegis })}.</b>` : '',
      fill(T.battle.maxHealth, { n: u.maxHp }),
      ...abilities(T.creatures[u.cre].ability),
      CREATURES[u.cre].fly ? T.battle.flies : '',
      u.tid ? fill(T.battle.colour, { text: G.sparkText(u.tid) }) : '',
      u.tid && !u.spark ? T.battle.sparkSpent : ''
    ].filter(Boolean)
  };
}
function renderCards(losses: Losses) {
  for (const side of ['A', 'B'] as const) renderCard(side, losses);
}
/* Tutto ciò che dipende dal puntatore e non dalla plancia: suggerimento, anteprima, schede e dettaglio */
export function renderPanels() {
  const losses = renderPreview();
  renderHint();
  renderCards(losses);
  renderInfo();
}
function renderCard(side: Side, losses: Losses) {
  const el = $('card' + side),
    { u, shown } = cardUnit(side);
  el.style.visibility = shown ? '' : 'hidden';
  const C = CREATURES[u.cre],
    lost = losses.get(u),
    stat = (i: IconName, label: string, v: string | number) =>
      `<span title="${label}"><i class="i-${i}">${icon(i, label)}</i>${v}</span>`;
  paint(
    el,
    `<span class="pic${backdrop(u)}">${portrait(u)}</span><h2>${nameOf(u)}${u.recruit ? T.battle.recruit : ''}</h2>${infoButton(side, nameOf(u))}<div class="stats">${stat('salute', T.battle.stats.health, `${u.hp}${lost ? `<em>→${u.hp - lost}</em>` : ''}`)}${stat('attacco', T.battle.stats.damage, u.danno + (C.range ? 0 : u.lama))}${u.tower ? '' : stat('velocita', T.battle.stats.steps, u.vel)}${C.range ? stat('tiro', T.battle.stats.range, C.range) : ''}</div>${details(side, unitInfo(u))}`
  );
}
