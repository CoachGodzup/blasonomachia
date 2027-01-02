/* ---------- La plancia: esagoni, pedine, barre, animazioni e strati SVG ---------- */
import { T, fill } from '../i18n/index.ts';
import * as G from '../core/rules.ts';
import {
  COLS,
  CREATURES,
  HH,
  HW,
  PR,
  ROWS,
  SPELLS,
  TERRAIN,
  activeUnit,
  hexCenter,
  inBoard,
  isStone,
  key,
  lineCells,
  reachable,
  spellCells,
  targetsOf,
  unitStatus,
  type UnitStatus
} from '../core/rules.ts';
import type { CreatureId, Hex, Point, Side, SpellSpec, Unit } from '../core/types.ts';
import { tokenHdUrl, tokenUrl, vfxUrl, type Drawing } from '../shared/assets.ts';
import { $, paint } from '../shared/dom.ts';
import { drawingOf } from '../shared/heraldry.ts';
import { iconPaths } from '../shared/icons.ts';
import { armsSvg } from './arms.ts';
import { fitBoard } from './camera.ts';
import { FX_MS, calm, fxSvg, shotOf, type Shot } from './effects.ts';
import { coverBorderSvg, edgePath, hexVerts, pts, reachBorderSvg, type Vertex } from './hexes.ts';
import { DECOR, SPRITES, TREES, propSvg, shadeHex } from './scenery.ts';
import { spellAim } from './spells.ts';
import { S, floats, mine, now, tokenId, trails, ui, type BoardContext } from './state.ts';

const BASE_FACE_RIGHT: Record<string, boolean> = {
  leone: false,
  aquila: false,
  grifone: true,
  cinghiale: false,
  lupo: false,
  viverna: false,
  serpente: false,
  cavallo: false,
  centauro: true,
  arciere: false,
  fuciliere: true,
  bombarda: false,
  torre: true,
  fante: false,
  cavaliere: true,
  gigante: true,
  'gigante-femmina': false,
  albero: true,
  angelo: true
};
const artFlip = (cre: Drawing, side: Side) => !!BASE_FACE_RIGHT[cre] !== (side === 'A');
const SIDE_COL = { A: '#a32a2a', B: '#27588f' };

/* Dietro la figura il colore della squadra; oro se la figura è già di quel colore */
export const backdrop = (u: Unit) => (u.tid === (u.side === 'A' ? 'rosso' : 'azzurro') ? ' plain' : '');
export const portrait = (u: Unit) => {
  const cre = drawingOf(u.cre, u.donna);
  return `<img src="${tokenUrl(cre, u.tid)}" alt="" draggable="false"${artFlip(cre, u.side) ? ' style="transform:scaleX(-1)"' : ''}>`;
};

export function buildBoard() {
  const sprites = Object.entries(SPRITES)
    .filter(([k]) => !k.startsWith('tile-'))
    .map(([k, s]) => `<image id="sc-${k}" href="${s.src}" x="${-s.w / 2}" y="${-s.h}" width="${s.w}" height="${s.h}"/>`)
    .join('');
  // la lava non ha una tessera nei pacchetti: croste scure e vene chiare disegnate qui
  const lava = `<g id="tile-lava"><path d="M-40 -14 l18 -8 14 10 -10 9 -20 -2 Z M8 6 l20 -9 16 8 -8 12 -22 1 Z M-18 16 l12 -5 9 8 -13 6 Z" fill="#8c2a0c" opacity=".55"/><path d="M-34 6 q14 -8 26 0 t30 -8 M-4 -22 q10 8 24 4" fill="none" stroke="#ffb02e" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`;
  const tiles = Object.keys(TERRAIN)
    .filter(t => t !== 'lava')
    .map(
      t =>
        `<image id="tile-${t}" href="${SPRITES['tile-' + t].src}" x="${-HW}" y="${-HH}" width="${2 * HW}" height="${2 * HH}" preserveAspectRatio="none"/>`
    )
    .concat(lava)
    .join('');
  const looks = new Map(S.units.map(u => [tokenId(u), tokenHdUrl(drawingOf(u.cre, u.donna), u.tid)]));
  const tokens = [...looks]
    .map(([id, href]) => `<image id="${id}" href="${href}" x="-32" y="-46" width="64" height="64"/>`)
    .join('');
  fitBoard();
  $('board').innerHTML =
    `<defs>${sprites}${tiles}${tokens}<marker id="punta" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffd23e"/></marker></defs>` +
    ['hexlayer', 'artlayer', 'barlayer', 'prevlayer', 'fxlayer', 'floatlayer']
      .map(c => `<g class="${c}"></g>`)
      .join('');
}

function hexSvg(q: number, r: number, ctx: BoardContext): string {
  const c = hexCenter(q, r),
    k = key(q, r),
    g = S.map.cells.get(k)!,
    low = g.tile === 'acqua' || g.tile === 'lava' ? 6 : 0,
    v = hexVerts({ x: c.x, y: c.y + low }),
    top = pts(v),
    col = TERRAIN[g.tile];
  const down = ([x, y]: Vertex): Vertex => [x, y + PR - low]; // l'acqua sta un po' più in basso: si vede la riva
  const face = (fill: string, stroke: string, w: number, dash = false) =>
    `<polygon points="${top}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"${dash ? ' stroke-dasharray="5 3"' : ''}/>`;
  const rch = ctx.reach.get(k),
    off = ctx.spellKind === 'offensiva';
  let ov = '';
  const site = g.site
    ? `<g pointer-events="none">${propSvg([g.site, c.x, c.y + (g.site === 'tempio' ? 20 : 22), g.site === 'tempio' ? 0.78 : 0.62])}</g>`
    : '';
  if (ctx.act && !S.over && ctx.act.q === q && ctx.act.r === r) ov = face('rgba(255,214,110,.3)', 'none', 0);
  if (ctx.cover.has(k)) ov = face('rgba(255,160,50,.3)', 'none', 0);
  if (rch && rch.d > 0) ov = face('rgba(190,222,255,.3)', 'rgba(226,237,255,.5)', 1.1);
  if (ctx.pick.has(k))
    ov = ctx.cover.has(k)
      ? face('rgba(255,120,20,.62)', 'rgba(255,240,215,.8)', 1.2)
      : face('rgba(255,255,255,.22)', '#fff', 2, true);
  if (ctx.atk.has(k)) ov = face('rgba(232,84,68,.6)', '#ffd0c7', 3);
  if (ctx.primary.has(k))
    ov = off ? face('rgba(240,110,50,.6)', '#ffe0c4', 3) : face('rgba(60,190,150,.6)', '#c8f5e6', 3);
  else if (ctx.splash.has(k))
    ov = off ? face('rgba(240,110,50,.24)', '#ffd9bd', 1.4, true) : face('rgba(60,190,150,.24)', '#c8f5e6', 1.4, true);
  return `<g class="hex" data-hex data-q="${q}" data-r="${r}">
    <polygon points="${pts([v[2], v[3], down(v[3]), down(v[2])])}" fill="${shadeHex(col, 0.6)}"/><polygon points="${pts([v[3], v[4], down(v[4]), down(v[3])])}" fill="${shadeHex(col, 0.72)}"/>
    ${face(col, col, 1)}<use href="#tile-${g.tile}" transform="translate(${c.x.toFixed(1)} ${(c.y + low).toFixed(1)}) scale(${(q * 7 + r * 5) % 3 ? 1 : -1} ${(q * 3 + r * 11) % 4 > 1 ? 1 : -1})"/>${g.shade ? face(g.shade, 'none', 0) : ''}${face('none', 'rgba(255,255,255,.22)', 1)}${g.decor ? `<g transform="translate(${(c.x + g.x!).toFixed(1)} ${(c.y + g.y!).toFixed(1)})">${DECOR[g.decor](g.petal)}</g>` : ''}${site}${ov}<polygon class="lit" points="${top}" fill="#fff"/></g>`;
}
const at = (u: Unit) => {
  const c = hexCenter(u.q, u.r);
  return `transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})"`;
};
const SIZE: Partial<Record<CreatureId, number>> = { gigante: 1.5, torre: 1.75, bombarda: 1.25 };
/* Il gigante copre le tre righe dietro di lui: se lì c'è qualcuno diventa semitrasparente */
const hides = (u: Unit) =>
  u.cre === 'gigante' &&
  S.units.some(
    o =>
      o !== u &&
      o.hp > 0 &&
      o.r < u.r &&
      u.r - o.r <= 3 &&
      Math.abs(hexCenter(o.q, o.r).x - hexCenter(u.q, u.r).x) < HW * 1.2
  );
export const tokenUse = (u: Unit) =>
  `<use href="#${tokenId(u)}" transform="translate(0 18) scale(${(artFlip(drawingOf(u.cre, u.donna), u.side) ? -1 : 1) * (SIZE[u.cre] || 1)} ${SIZE[u.cre] || 1}) translate(0 -18)"/>`;
function unitArtSvg(u: Unit): string {
  const free =
    mine() &&
    u.side === S.turn &&
    !u.done &&
    !u.tower &&
    G.canAct(u) &&
    !activeUnit()?.moved &&
    !activeUnit()?.attacked;
  const state = u.id === S.active ? ' active' : free ? ' free' : '';
  return `<g class="unit${u.done && !S.over ? ' done' : ''}" ${at(u)}>${u.tower ? '<ellipse cy="12" rx="24" ry="9" opacity=".34"/>' : `<ellipse class="base ${u.side.toLowerCase()}${state}" cy="9" rx="37" ry="19" pathLength="96"/>`}<g data-u="${u.id}"${hides(u) ? ' opacity=".55"' : ''}${isStone(u) ? ' class="pietra"' : ''}>${tokenUse(u)}${u.tower ? `<g transform="translate(-18 -50) scale(.12)">${armsSvg(u.side, 'arms' + u.side)}</g>` : ''}</g></g>`;
}
export const SKULL = '☠';
export const label = (text: string | number) =>
  `<text y="29" text-anchor="middle" font-size="${text === SKULL ? 17 : 14}" font-weight="700" fill="#fff" stroke="#160f08" stroke-width="2.5" paint-order="stroke">${text}</text>`;
/* Barra della salute sotto la pedina: `from` e `to` sono la parte che lampeggia, quella che si sta per perdere o recuperare */
export function barSvg(u: Unit, from = u.hp, to = u.hp, text: string | number = u.hp): string {
  const w = (n: number) => ((46 * n) / u.maxHp).toFixed(1),
    low = Math.min(from, to),
    pct = low / u.maxHp,
    col = pct > 0.5 ? '#3f8f45' : pct > 0.25 ? '#b9791a' : '#b5382a';
  const change =
    from === to
      ? ''
      : `<rect class="change${to > from ? ' gain' : to <= 0 ? ' fatal' : ''}" x="${(-23 + (46 * low) / u.maxHp).toFixed(1)}" y="17" width="${w(Math.abs(from - to))}" height="14" rx="2"/>`;
  return `<rect x="-25" y="15" width="50" height="18" rx="5" fill="#160f08"/><rect x="-23" y="17" width="${w(low)}" height="14" rx="3" fill="${col}"/>${change}${label(text)}`;
}
type Badge = [mark: string, fill: string, title: string];
const BADGE: Partial<Record<UnitStatus, Badge>> = {
  stone: [T.battle.stone.mark, '#d5d5d0', T.battle.stone.title],
  reload: [T.battle.reload.mark, '#e3d3b4', T.battle.reload.title],
  trapped: [T.battle.trapped.mark, '#c9a86a', T.battle.trapped.title]
};
/* Lo scudo dell'angelo, finché non para un colpo */
const aegisSvg = (x: number, n: number) =>
  `<g class="aegis" transform="translate(${x} -24)"><title>${fill(T.battle.shielded, { n })}</title><circle r="10" fill="#ffe08a" stroke="#2a2118" stroke-width="1.800"/><g transform="scale(.24)" fill="#2a2118">${iconPaths('scudo')}</g></g>`;
/* Barra sotto la pedina, disco per la torre, il segno di chi perde la mossa e quello di chi è protetto */
function unitUiSvg(u: Unit): string {
  const disc = (x: number, y: number, r: number, fill: string, ink: string, text: string | number, title: string) =>
    `<g transform="translate(${x} ${y})"><title>${title}</title><circle r="${r}" fill="${fill}" stroke="#2a2118" stroke-width="1.800"/><text y="${r * 0.38}" text-anchor="middle" font-size="${r * 1.15}" font-weight="700" fill="${ink}">${text}</text></g>`;
  const row = u.tower ? disc(0, 24, 17, SIDE_COL[u.side], '#fff4e2', u.hp, T.battle.towerHealth) : barSvg(u);
  const x = u.side === 'A' ? 26 : -26,
    status = unitStatus(u),
    st = status && BADGE[status];
  return `<g class="unit" ${at(u)}><g data-u="${u.id}">${row}${st ? disc(x, -24, 10, st[1], '#2a2118', st[0], st[2]) : ''}${u.aegis ? aegisSvg(-x, u.aegis) : ''}</g></g>`;
}

/** How long a push lasts, and how long a fallen unit takes to fade, in ms. */
const SLIDE_MS = 520,
  FADE_MS = 220;
const anims = new Map<number, { frames: Keyframe[]; dur: number; easing: string; t0: number }>(),
  lastPos = new Map<number, Point>();
export function resetMotion(): void {
  anims.clear();
  lastPos.clear();
}
const shift = (x: number, y: number) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
/** `easing` bends the whole animation: who waits for a blow to land keeps it linear, or the wait is cut short. */
function startAnim(u: Unit, frames: Keyframe[], dur: number, easing = 'linear'): void {
  if (!calm.matches) anims.set(u.id, { frames, dur, easing, t0: now() });
}
/** A fallen unit stays on the board until the blow that brings it down has landed, `wait` ms from now. */
export function fadeAway(u: Unit, wait: number): void {
  const dur = wait + FADE_MS;
  startAnim(u, [{ opacity: 1 }, { opacity: 1, offset: wait / dur }, { opacity: 0 }], dur);
}
function isLeaving(u: Unit): boolean {
  const a = anims.get(u.id);
  return u.hp <= 0 && !!a && now() - a.t0 < a.dur;
}
function trackMove(u: Unit): void {
  const c = hexCenter(u.q, u.r),
    p = lastPos.get(u.id);
  lastPos.set(u.id, c);
  if (!p || (p.x === c.x && p.y === c.y)) return;
  const dx = p.x - c.x,
    dy = p.y - c.y,
    hop = CREATURES[u.cre].fly ? 46 : 16;
  if (u.slid !== undefined) {
    // chi è spinto striscia
    const from = { transform: shift(dx, dy) },
      falls = u.hp <= 0,
      dur = u.slid + SLIDE_MS + (falls ? FADE_MS : 0),
      offset = u.slid / dur,
      frames: Keyframe[] = [from, { ...from, offset, easing: 'ease-out' }, { transform: 'none' }];
    if (falls) frames.splice(2, 1, { transform: 'none', opacity: 1, offset: 1 - FADE_MS / dur }, { opacity: 0 });
    delete u.slid;
    return startAnim(u, frames, dur);
  } // prima il colpo, poi la scivolata
  startAnim(
    u,
    [0, 0.25, 0.5, 0.75, 1].map(t => ({ transform: shift(dx * (1 - t), dy * (1 - t) - hop * 4 * t * (1 - t)) })),
    380,
    'ease-out'
  );
}
export function animateClash(att: Unit, def: Unit | Hex, far: boolean): void {
  const a = hexCenter(att.q, att.r),
    d = hexCenter(def.q, def.r),
    dx = d.x - a.x,
    dy = d.y - a.y;
  const wait = far ? G.flightOf(att) : 120;
  if (far) {
    const shot: Shot = { shot: shotOf(att.cre), x: a.x, y: a.y, dx, dy, t0: now(), flight: wait };
    S.fx.push(shot);
    const game = S;
    setTimeout(() => {
      game.fx = game.fx.filter(f => f !== shot);
    }, wait + FX_MS);
  }
  startAnim(
    att,
    (far ? [0, -0.05, 0] : [0, -0.15, 0.5, 0]).map(k => ({ transform: shift(dx * k, dy * k) })),
    360,
    'ease-out'
  );
  // un esagono vuoto non si muove; a chi prende in pieno la bomba bastano lo scoppio e il numero
  if (!('id' in def) || CREATURES[att.cre].sparpaglia) return;
  startAnim(
    def,
    [0, 0, 0.16, -0.08, 0].map((k, i) => ({
      transform: shift(dx * k, dy * k),
      offset: i && (wait + 120 * (i - 1)) / (wait + 360)
    })),
    wait + 360
  );
}
/** How long until every unit on the board stands still, in ms. */
export const motionLeft = () => Math.max(0, ...[...anims.values()].map(a => a.t0 + a.dur - now()));
function playAnims() {
  for (const [id, a] of anims) {
    const t = now() - a.t0;
    if (t >= a.dur) {
      anims.delete(id);
      continue;
    }
    $('board')
      .querySelectorAll(`[data-u="${id}"]`)
      .forEach(el => {
        el.animate(a.frames, { duration: a.dur, easing: a.easing, fill: 'forwards' }).currentTime = t;
      });
  }
}
function boardCtx(): BoardContext {
  const act = activeUnit(),
    ctx: BoardContext = {
      act,
      reach: new Map(),
      atk: new Set(),
      primary: new Set(),
      splash: new Set(),
      pick: new Set(),
      cover: new Set(),
      spellKind: null
    };
  if (!mine()) return ctx;
  if (ui.spell) {
    const { bg, forza, start } = ui.spell,
      sp: SpellSpec = SPELLS[bg],
      tgt = spellAim();
    ctx.spellKind = sp.dif ? 'difesa' : 'offensiva';
    if (sp.kind === 'amico' || sp.kind === 'nemico')
      for (const t of G.spellTargets(S.turn, bg)) ctx.pick.add(key(t.q, t.r));
    if (sp.kind === 'linea' && start)
      for (let d = 0; d < 6; d++) {
        const c = lineCells(start.q, start.r, d, 2)[1];
        if (c) ctx.pick.add(key(...c));
      }
    if (tgt) {
      for (const [q, r] of spellCells(bg, forza, tgt)) ctx.splash.add(key(q, r));
      ctx.primary.add(key(tgt.q, tgt.r));
    }
    return ctx;
  }
  if (!act) return ctx;
  ctx.reach = reachable(act);
  for (const e of [...targetsOf(act), ...G.quakeBlows(act).map(b => b.foe)]) ctx.atk.add(key(e.q, e.r));
  for (const a of G.coverOf(act)) ctx.cover.add(key(a.q, a.r));
  for (const a of G.aimsOf(act)) ctx.pick.add(key(a.q, a.r));
  return ctx;
}
/* Cupole, fuochi e voragini che restano sulla plancia */
function zonesSvg(): string {
  const out: string[] = [];
  for (const z of S.zones)
    for (const [q, r] of z.cells) {
      const c = hexCenter(q, r),
        poly = hexVerts(c);
      if (z.kind === 'cupola')
        out.push(
          `<polygon points="${pts(poly)}" fill="rgba(255,214,90,.3)" stroke="#ffe08a" stroke-width="3" stroke-dasharray="6 4" stroke-linejoin="round"/>`
        );
      else
        out.push(
          `<polygon points="${pts(poly)}" fill="rgba(235,90,30,.4)" stroke="#ff9a52" stroke-width="2.5" stroke-linejoin="round"/><image class="fiamma" href="${vfxUrl('fuoco-fiamma')}" x="${(c.x - 22).toFixed(1)}" y="${(c.y - 34).toFixed(1)}" width="44" height="44"/>`
        );
    }
  for (const g of S.map.cells.values())
    if (g.wall === 'voragine') {
      const c = hexCenter(g.q, g.r);
      out.push(
        `<polygon points="${pts(hexVerts(c))}" fill="rgba(12,4,24,.88)" stroke="#6a4fa0" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 2).toFixed(1)}" rx="26" ry="12" fill="#000" stroke="#3b2566" stroke-width="3"/><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 4).toFixed(1)}" rx="15" ry="6" fill="#1a0b30"/>`
      );
    }
  return out.length ? `<g pointer-events="none">${out.join('')}</g>` : '';
}
export function renderBoard() {
  const svg = $<SVGSVGElement>('board'),
    layer = (c: string, html: string) => paint(svg.querySelector('.' + c)!, html),
    ctx = boardCtx(),
    t = now();
  let hexes = '';
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (inBoard(q, r)) hexes += hexSvg(q, r, ctx);
  const rim =
    S.map.edge === 'muro'
      ? [...S.map.cells.values()].map(c => edgePath(c.q, c.r, (a, b) => !inBoard(a, b))).join('')
      : '';
  layer(
    'hexlayer',
    hexes +
      zonesSvg() +
      (rim
        ? `<g pointer-events="none" fill="none" stroke-linecap="round"><path d="${rim}" stroke="#3b2a1c" stroke-width="11"/><path d="${rim}" stroke="#a98a63" stroke-width="6" stroke-dasharray="14 3"/></g>`
        : '') +
      coverBorderSvg(ctx.cover) +
      reachBorderSvg(ctx.reach)
  );
  const units = S.units.filter(u => u.hp > 0 || isLeaving(u)).sort((a, b) => a.r - b.r || a.q - b.q);
  units.forEach(trackMove);
  if (units.some(u => !document.getElementById(tokenId(u)))) throw new Error('a unit has no drawing');
  const rocks = [...S.map.cells.values()]
    .filter(c => c.wall === 'roccia')
    .map(({ q, r, rock, prop = '' }) => {
      const c = hexCenter(q, r);
      return {
        r,
        svg: TREES[prop]
          ? `<g pointer-events="none"><ellipse cx="${c.x}" cy="${c.y + 12}" rx="24" ry="9" opacity=".25"/>${propSvg([prop, c.x, c.y + 18, TREES[prop]])}</g>`
          : `<g pointer-events="none"><ellipse cx="${c.x}" cy="${c.y + 12}" rx="32" ry="11" opacity=".25"/>${propSvg(['rock' + rock, c.x - 5, c.y + 18, 1])}${propSvg(['stone1', c.x + 22, c.y + 22, 0.7])}</g>`
      };
    });
  layer(
    'artlayer',
    [...units.map(u => ({ r: u.r, svg: unitArtSvg(u) })), ...rocks]
      .sort((a, b) => a.r - b.r)
      .map(x => x.svg)
      .join('')
  );
  layer(
    'barlayer',
    units
      .filter(u => u.hp > 0)
      .map(unitUiSvg)
      .join('')
  );
  layer('fxlayer', S.fx.map(f => fxSvg(f, t)).join(''));
  layer(
    'floatlayer',
    trails
      .map(({ from: a, to: b, t0 }) => {
        const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        return `<g class="scia" fill="none" style="animation-delay:${((t0 - t) / 1000).toFixed(2)}s"><path d="${d}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="${d}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/></g>`;
      })
      .join('') +
      floats
        .map(
          f =>
            `<g class="floater" transform="translate(${f.x.toFixed(1)} ${(f.y - 36).toFixed(1)})"><text text-anchor="middle" font-size="30" font-weight="700" fill="${f.kind === 'heal' ? '#b6ffc5' : '#ff8f7a'}" stroke="#160f08" stroke-width="5" paint-order="stroke" style="animation-delay:${((f.t0 - t) / 1000).toFixed(2)}s">${f.text}</text></g>`
        )
        .join('')
  );
  svg.classList.toggle('can-move', mine());
  playAnims();
}
