/* The computer: tries every unit, hex and target, and keeps the most rewarding move. */
import { DIFFICULTY, capoOf, magie } from './company.ts';
import {
  C,
  S,
  URTO,
  alive,
  around,
  closeHit,
  isStone,
  isWall,
  lineCells,
  outcome,
  ready,
  roarTargets,
  shove,
  sideOf,
  siteAt,
  spellCells,
  targetsOf,
  towerOf,
  treeCells,
  warded
} from './game.ts';
import { DIRS, fromCube, hexDist, inBoard, key, neighbors, toCube } from './hex.ts';
import { doomed, slides } from './ground.ts';
import { blowTo } from './blow.ts';
import { quake, stompTargets } from './quake.ts';
import { rampartsOf } from './ramparts.ts';
import { softened } from './sparks.ts';
import { FUOCO, SPELLS } from './spells.ts';
import { reachable } from './walk.ts';
import type { Cube, Hex, KnownSpell, MapCell, Outcome, Pair, Plan, Side, SpellTarget, Step, Unit } from './types.ts';

/* I pesi in questo file sono nella scala di salute e danni: 10 punti = un colpo leggero. */
interface SpellChoice {
  m: KnownSpell;
  tgt: SpellTarget;
  score: number;
}

const worth = (u: Unit) => (u.tower ? 0 : 20 + u.danno + (u.done ? 0 : 10)); // togliere di mezzo chi deve ancora muovere vale di più
function stepsTo(goals: Hex[], fly = false, open?: MapCell) {
  const dist = new Map(goals.map(g => [key(g.q, g.r), 0]));
  let edge = goals.map((g): Pair => [g.q, g.r]);
  for (let d = 1; edge.length; d++) {
    const next: Pair[] = [];
    for (const [q, r] of edge)
      for (const [a, b] of neighbors(q, r))
        if (inBoard(a, b) && !dist.has(key(a, b)) && (fly || !isWall(a, b) || (open?.q === a && open.r === b))) {
          dist.set(key(a, b), d);
          next.push([a, b]);
        }
    edge = next;
  }
  return (q: number, r: number) => dist.get(key(q, r)) ?? 30;
}
/* Staying where the lava is about to rise weighs more than any blow */
const DOOM = 100;
/* Whether a push of one step from (q, r) takes the unit out of the game. It is really moved there: a slide can cross the hex it left */
function fatal(u: Unit, q: number, r: number, dir: Cube): boolean {
  const was = { q: u.q, r: u.r };
  Object.assign(u, { q, r });
  const o = shove(u, dir, 1);
  Object.assign(u, was);
  return o.drown || o.fall;
}
/* Whether an attack of `e` moves the unit when it stands there. The giant never attacks */
const canPush = (e: Unit, u: Unit, at: Hex): boolean =>
  !C(e).terremoto && (!!capoOf(e.side).spinta || (!C(u).fermo && (!!C(e).spinge || slides(u, at))));
export function danger(u: Unit, q: number, r: number): number {
  const foes = alive(sideOf(u.side)).filter(e => !e.reload && !e.stunned),
    hit = foes.filter(e => hexDist(q, r, e.q, e.r) <= e.vel + (C(e).range || 1)); // chi è in un tempio, per l'IA, rischia un po' meno
  const wet = hit.some(e => canPush(e, u, { q, r })) && DIRS.some(d => fatal(u, q, r, d));
  return hit.reduce((n, e) => n + e.danno * (e.done ? 0.5 : 1), 0) + (wet ? 30 : 0);
}
function rate(u: Unit, e: Unit, o: Outcome, w: number): number {
  let s =
    o.lost * (e.tower ? 1.4 * w : 1) +
    (o.kill ? (e.tower ? 10000 : worth(e)) : 0) -
    o.ret -
    (o.ret >= u.hp ? worth(u) : 0) +
    (o.stun ? e.danno * (e.done ? 0.8 : 1.2) : 0);
  if (o.crash)
    s +=
      (o.crash.side === u.side ? -1.2 : 1) *
      (URTO * (o.crash.tower ? 1.4 : 1) + (o.crash.hp <= URTO ? worth(o.crash) + (o.crash.tower ? 10000 : 0) : 0));
  for (const v of o.near) s += Math.min(o.blast, v.hp) + (v.hp <= o.blast ? worth(v) : 0);
  if (o.mute) s += 5 * Math.min(2, alive(u.side).filter(a => !a.done).length - 1) * Math.min(1, closeHit(e) / 20);
  if (o.land && !o.kill) {
    const t = towerOf(u.side);
    s +=
      1.5 * (hexDist(o.land.q, o.land.r, t.q, t.r) - hexDist(e.q, e.r, t.q, t.r)) +
      3 *
        alive(u.side).filter(a => a !== u && !a.done && hexDist(a.q, a.r, o.land!.q, o.land!.r) <= (C(a).range || 1))
          .length;
  }
  s += o.heal;
  if (o.root) s += e.danno * (e.done ? 0.2 : 0.6);
  if (o.burn) s += FUOCO * 0.7;
  return s;
}
export const FOCUS: Record<Side, number> = { A: 1, B: 1 };
const MANA_VALE = 14; // quanto vale per l'IA un punto di mana: lancia solo se la magia rende più di così
const hitGain = (e: Unit, d: number, w: number) => {
  const lost = Math.min(softened(e, d), e.hp);
  return lost * (e.tower ? 1.4 * w : 1) + (lost >= e.hp ? (e.tower ? 10000 : worth(e)) : 0);
};
/* La magia che rende di più in questo momento, con il bersaglio, oppure null */
function bestSpell(side: Side): SpellChoice | null {
  const w = FOCUS[side],
    foes = [...alive(sideOf(side)), towerOf(sideOf(side))].filter(e => !warded(e) && !(e.tower && e.novice)),
    mine = [...alive(side), towerOf(side)];
  let best = null as SpellChoice | null;
  const keep = (m: KnownSpell, tgt: SpellTarget, gain: number) => {
    const score = gain - MANA_VALE * m.costo;
    if (score > 0 && (!best || score > best.score)) best = { m, tgt, score };
  };
  // ogni magia si prova a tutte le forze che il mana permette
  const options = magie(side).flatMap(({ bg, forza }) =>
    Array.from({ length: Math.min(forza, S.mana[side]) }, (_, k) => ({ bg, forza: k + 1, costo: k + 1 }))
  );
  for (const m of options) {
    const i = m.forza - 1,
      inside = (cells: Pair[], list: Unit[]) => list.filter(e => cells.some(([q, r]) => q === e.q && r === e.r));
    if (m.bg === 'oro')
      for (const a of mine) {
        const cells = spellCells('oro', m.forza, a),
          got = inside(cells, mine).filter(u => !warded(u));
        keep(
          m,
          { q: a.q, r: a.r },
          got.reduce((n, u) => n + Math.min(u.hp, danger(u, u.q, u.r)) * 0.8 * (1 + SPELLS.oro.dura[i] * 0.5), 0)
        );
      }
    else if (m.bg === 'argento')
      for (const a of alive(side)) {
        const near = alive(side).filter(
          v => v !== a && hexDist(v.q, v.r, a.q, a.r) <= (SPELLS.argento.vicini[i] ? 1 : 0)
        );
        keep(
          m,
          { q: a.q, r: a.r },
          1.2 *
            (Math.min(SPELLS.argento.cura[i], a.maxHp - a.hp) +
              near.reduce((n, v) => n + Math.min(SPELLS.argento.vicini[i], v.maxHp - v.hp), 0)) +
            (m.forza === 3 && isStone(a) ? a.danno : 0)
        );
      }
    else if (m.bg === 'rosso')
      for (const c of new Map(
        foes.flatMap(e => around(e.q, e.r, 1).map((p): [string, Pair] => [key(...p), p]))
      ).values()) {
        const cells = spellCells('rosso', m.forza, { q: c[0], r: c[1] });
        keep(
          m,
          { q: c[0], r: c[1] },
          inside(cells, foes).reduce(
            (n, e) => n + hitGain(e, SPELLS.rosso.danno[i], w) + (e.tower ? 0 : 3.5 * SPELLS.rosso.brucia[i]),
            0
          )
        );
      }
    else if (m.bg === 'nero')
      for (const e of foes) {
        if (!e.tower)
          keep(m, { q: e.q, r: e.r }, hitGain(e, SPELLS.nero.danno[i] === Infinity ? e.hp : SPELLS.nero.danno[i], w));
      }
    else if (m.bg === 'verde')
      for (const c of new Map(
        foes.filter(e => !e.tower).flatMap(e => around(e.q, e.r, 1).map((p): [string, Pair] => [key(...p), p]))
      ).values()) {
        const trees = treeCells(SPELLS.verde.alberi[i], c[0], c[1]);
        keep(
          m,
          { q: c[0], r: c[1] },
          foes
            .filter(e => !e.tower && trees.some(([q, r]) => hexDist(q, r, e.q, e.r) === 1))
            .reduce(
              (n, e) =>
                n +
                (e.done ? 0.3 : 1) * e.danno * 0.9 +
                Math.min(SPELLS.verde.morso[i], e.hp) +
                (e.hp <= SPELLS.verde.morso[i] ? worth(e) : 0),
              0
            )
        );
      }
    else if (m.bg === 'azzurro')
      for (const e of foes) {
        if (e.tower || C(e).fermo) continue;
        for (let dir = 0; dir < 6; dir++)
          for (const back of [0, 1]) {
            const c = toCube(e.q, e.r),
              d = DIRS[dir],
              [q, r] = fromCube(c.x - d.x * back, c.y - d.y * back, c.z - d.z * back);
            if (!inBoard(q, r)) continue;
            const hit = inside(lineCells(q, r, dir, SPELLS.azzurro.lung[i]), foes).filter(v => !v.tower && !C(v).fermo);
            keep(
              m,
              { q, r, dir },
              hit.reduce((n, v) => {
                const o = shove(v, d, SPELLS.azzurro.spinta[i]),
                  dead = o.fall || o.drown,
                  bump = o.rock || o.crash ? Math.min(URTO, v.hp) : 0;
                return (
                  n +
                  hitGain(v, SPELLS.azzurro.danno[i], w) * 0.8 +
                  (dead
                    ? worth(v) + v.hp
                    : bump +
                      (bump >= v.hp ? worth(v) : 0) +
                      (o.crash ? (o.crash.side === side ? -1.2 : 1) * URTO : 0)) +
                  1.2 * SPELLS.azzurro.spinta[i]
                );
              }, 0)
            );
          }
      }
  }
  return best;
}
/* Mossa a caso tra quelle legali: alle difficoltà basse l'IA ogni tanto sbaglia del tutto */
function randomPlan(side: Side): Plan | null {
  const mine = ready(side);
  if (!mine.length) return null;
  const u = mine[Math.floor(Math.random() * mine.length)];
  const cells = [...reachable(u).values()];
  const dest = cells[Math.floor(Math.random() * cells.length)] || { q: u.q, r: u.r, d: 0 };
  const was = { q: u.q, r: u.r, moved: u.moved };
  Object.assign(u, { q: dest.q, r: dest.r, moved: dest.d });
  const ts = targetsOf(u);
  const target = ts.length && Math.random() < 0.5 ? ts[Math.floor(Math.random() * ts.length)] : null;
  Object.assign(u, was);
  return { u, dest, target, spell: null, score: -Infinity };
}
/* A blow to a wall is worth the steps it saves, in proportion to how much of the wall it brings down; 12 is what it costs not to strike an enemy */
const breachGain = (u: Unit, wall: MapCell, saved: number) => saved * 6 * Math.min(1, blowTo(u, wall) / wall.hp!) - 12;
type Steps = ReturnType<typeof stepsTo>;
interface Breach {
  wall: MapCell;
  /** Steps to the closest enemy if this wall were down. */
  through: Steps;
}
/** The walls worth a blow from where the unit stands: those that shorten its way. Flyers need none. */
function breachesFrom(u: Unit, steps: Steps, breaches: Breach[]): { wall: MapCell; gain: number }[] {
  if (C(u).fly || !breaches.length) return [];
  const inReach = rampartsOf(u);
  return breaches.flatMap(({ wall, through }) => {
    const saved = steps(u.q, u.r) - through(u.q, u.r);
    return saved > 0 && inReach.includes(wall) ? { wall, gain: breachGain(u, wall, saved) } : [];
  });
}
export function plan(side: Side): Plan | null {
  const d = DIFFICULTY[side] ?? 1;
  const foes = [...alive(sideOf(side)), towerOf(sideOf(side))],
    bold = S.round > 3 ? 3 : 10;
  if (d < 1 && Math.random() < (1 - d) * 0.35) return randomPlan(side); // a difficoltà basse ogni tanto una mossa a caso
  // una magia non toglie niente alle pedine: si lancia appena rende più del mana che costa, poi si decide la mossa
  const sp = d >= 0.6 ? bestSpell(side) : null, // le magie solo da difficoltà media in su
    [first] = ready(side);
  if (sp && first) {
    const { m, tgt, score } = sp;
    return { u: first, dest: { q: first.q, r: first.r, d: 0 }, target: null, spell: { ...m, tgt }, score };
  }
  let best = null as Plan | null;
  const noise = () => (Math.random() * 2 - 1) * (1 - d) * 30; // rumore sul punteggio: una mossa buona, non sempre la migliore
  const keep = (p: Plan) => {
    p.score += noise();
    if (!best || p.score > best.score) best = p;
  };
  const breaches = [...S.map.cells.values()]
    .filter(c => c.hp)
    .map(wall => ({ wall, through: stepsTo(foes, false, wall) }));
  for (const u of ready(side)) {
    const steps = stepsTo(foes, C(u).fly),
      d0 = steps(u.q, u.r),
      was = { q: u.q, r: u.r, moved: u.moved };
    for (const i of reachable(u).values()) {
      Object.assign(u, was);
      const risk = danger(u, i.q, i.r) / u.hp + (doomed(u, i) ? DOOM : 0);
      Object.assign(u, { q: i.q, r: i.r, moved: i.d });
      const tremor = quake(u);
      const stunned = tremor ? stompTargets(u, i.q, i.r).filter(e => !warded(e)) : [];
      const stompGain = stunned.reduce((n, e) => n + hitGain(e, tremor, FOCUS[side]), 0);
      const slain = new Set(stunned.filter(e => e.hp <= softened(e, tremor)));
      const roar = roarTargets(u)
        .filter(e => !warded(e) && !e.rooted)
        .reduce((n, e) => n + e.danno * (e.done ? 0.2 : 0.6), 0);
      for (const e of targetsOf(u)) {
        if (slain.has(e)) continue;
        const hp = e.hp,
          shaken = tremor && stunned.includes(e);
        if (shaken) e.hp -= softened(e, tremor);
        const o = outcome(u, e);
        e.hp = hp;
        keep({ u, dest: i, target: e, score: rate(u, e, o, FOCUS[side]) + stompGain - risk * 5 });
      }
      const nearer = (d0 - steps(i.q, i.r)) * 3.5;
      for (const { wall, gain } of breachesFrom(u, steps, breaches))
        keep({ u, dest: i, target: null, rampart: wall, score: nearer + gain - risk * bold });
      const st = siteAt(i.q, i.r),
        gain = st ? (st.cura ? Math.min(st.cura, u.maxHp - u.hp) * 0.6 : C(u).range ? 6 : 0) : 0;
      keep({
        u,
        dest: i,
        target: null,
        score: gain + roar - (stompGain || roar ? 0 : 20) + nearer + stompGain - risk * bold - i.d * 0.1
      });
      Object.assign(u, was);
    }
  }
  return best;
}
/* Aquila: dopo il colpo va dove rischia meno */
export function retreat(u: Unit): Step | null {
  if (!C(u).fugge || u.hp <= 0) return null;
  const to = [...reachable(u).values()].sort((a, b) => danger(u, a.q, a.r) - danger(u, b.q, b.r) || a.d - b.d)[0];
  return to && to.d ? to : null;
}
