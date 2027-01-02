/* Maps: every seed draws half a board, the other half is the same turned by 180°. */
import { COLS, ROWS, hexDist, inBoard, key, neighbors } from './hex.ts';
import { hashSeed, mulberry32 } from './random.ts';
import { T } from '../i18n/index.ts';
import type { Edge, GameMap, MapCell, MapId, Pair, SiteId, Terrain, Wall } from './types.ts';

/* ---------- Mappe ----------
   Ogni seed ha la sua mappa. Si disegna metà plancia e l'altra metà è la stessa girata di 180°, così nessuno è avvantaggiato.
   Ordine: lago con l’isola, sentiero tra le torri, laghi, zone di terreno con le rocce, dettagli. Il sentiero resta sempre libero.
   Rocce e acqua fermano chi cammina e nessuno ci si ferma sopra; chi vola le scavalca. Le rocce fermano anche i tiri, l'acqua no.
   Il tipo di terreno è solo estetico, tranne i liquidi: la lava ferma, affoga e si scavalca come l'acqua (stesso muro). */
interface MapSpec {
  base: Terrain;
  zone: Terrain | null;
  rocks: Pair;
  edge: Edge;
  lake?: Pair;
  /** What the lake is made of: water unless stated. */
  liquid?: Terrain;
  /** A central lake with a strip of land in the middle, reached only by flying. */
  isle?: boolean;
  /** Walls that can be knocked down, always at the same places: the hexes of the top half. They leave no room for the watchtower. */
  ramparts?: Pair[];
  /** What the path is made of: earth unless stated. */
  path?: Terrain;
}
/** Health of a wall: two blows for most units. */
export const RAMPART_HP = 30;
export const TERRAIN: Record<Terrain, string> = {
  verde: '#6F9E5E',
  terra: '#B5986A',
  rosso: '#B0524A',
  pietra: '#7D8084',
  nero: '#34333B',
  bianco: '#DDE3E8',
  acqua: '#5B8FB5',
  lava: '#E2641E'
};
const MAPS: Record<MapId, MapSpec> = {
  rocche: { base: 'verde', zone: null, rocks: [4, 6], edge: 'vuoto' },
  cava: { base: 'verde', zone: 'pietra', rocks: [4, 6], edge: 'muro' },
  lande: {
    base: 'rosso',
    zone: 'pietra',
    rocks: [3, 4],
    lake: [2, 3],
    liquid: 'lava',
    edge: 'muro'
  },
  laghi: { base: 'verde', zone: null, rocks: [3, 4], lake: [4, 6], edge: 'vuoto' },
  lago: { base: 'verde', zone: null, rocks: [2, 3], isle: true, edge: 'vuoto' },
  ossidiana: { base: 'nero', zone: 'pietra', rocks: [4, 6], edge: 'muro' },
  neve: { base: 'bianco', zone: null, rocks: [3, 4], edge: 'vuoto' },
  // a wall across the board, with a gate in the middle and a narrow gap on each side
  vallo: {
    base: 'verde',
    zone: null,
    rocks: [0, 0],
    path: 'pietra',
    ramparts: [
      [4, 0],
      [3, 1],
      [5, 2],
      [3, 3],
      [4, 3]
    ],
    edge: 'muro'
  }
};
/* L'isola del lago (riga centrale) e, per la sola metà alta, l'acqua che la circonda: l'altra metà è speculare */
export const ISLE: Pair[] = [
  [3, 4],
  [4, 4],
  [5, 4]
];
const MOAT: Pair[] = [
  [2, 3],
  [3, 3],
  [4, 3],
  [5, 3],
  [2, 4]
];
const twin = (q: number, r: number): Pair => [COLS - 1 - (r & 1) - q, ROWS - 1 - r];
/* Bonus delle caselle (SITE) e dove stanno nella mappa 'classico' */
export const SITE: Record<SiteId, { cura?: number; mira?: number }> = {
  tempio: { cura: 20 },
  vedetta: { mira: 10 }
};
const SITES: [SiteId, number, number][] = [
  ['tempio', 2, 1],
  ['vedetta', 4, 2]
];
const CLASSIC_SITES: [SiteId, number, number][] = [
  ['tempio', 4, 2],
  ['vedetta', 6, 2]
];
const CLASSIC = [
  [2, 3],
  [5, 3],
  [3, 1],
  [5, 1]
]; // seed 'classico': sempre le stesse otto rocce
export const wallAt = (map: GameMap, q: number, r: number): Wall | null => map.cells.get(key(q, r))?.wall ?? null;
export function makeMap(seed: string): GameMap {
  const rnd = mulberry32(hashSeed('mappa:' + seed)),
    int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1)),
    of = <T>(a: T[]): T => a[int(0, a.length - 1)];
  const type = seed === 'classico' ? 'rocche' : of(Object.keys(MAPS) as MapId[]),
    M = MAPS[type],
    [cq, cr] = [4, 4];
  const open = (q: number, r: number) => inBoard(q, r) && q >= 2 && twin(q, r)[0] >= 2; // fuori dagli schieramenti
  for (let attempt = 0; ; attempt++) {
    const cells = new Map<string, MapCell>(),
      at = (q: number, r: number) => cells.get(key(q, r))!;
    for (let r = 0; r < ROWS; r++)
      for (let q = 0; q < COLS; q++)
        if (inBoard(q, r)) cells.set(key(q, r), { q, r, tile: M.base, wall: null, road: false });
    const put = (q: number, r: number, p: Partial<MapCell>) => {
      Object.assign(at(q, r), p);
      Object.assign(at(...twin(q, r)), p);
    };
    const near = (q: number, r: number) => neighbors(q, r).filter(([a, b]) => inBoard(a, b));

    /* Caselle con un bonus, percorribili, sempre negli stessi posti (una per metà, la seconda speculare): il tempio nelle retrovie
       di ciascuno, la torre di guardia sulla colonna di mezzo, contesa. Si posano per prime: laghi e rocce le rispettano. */
    for (const [k, q, r] of seed === 'classico' ? CLASSIC_SITES : SITES)
      if (!(M.ramparts && k === 'vedetta')) put(q, r, { site: k });
    for (const [q, r] of M.ramparts ?? []) put(q, r, { wall: 'roccia', hp: RAMPART_HP });

    if (M.isle) {
      for (const [q, r] of MOAT) put(q, r, { tile: 'acqua', wall: 'acqua' });
    }

    const cost = new Map<string, number>(),
      from = new Map<string, string>(),
      todo = new Set([...cells.keys()]); // sentiero: il percorso meno faticoso dalla torre al centro
    const toll = new Map([...cells.keys()].map(k => [k, 1 + rnd() * 5]));
    cost.set(key(0, 4), 0);
    while (todo.size) {
      const k = [...todo].reduce((a, b) => ((cost.get(b) ?? Infinity) < (cost.get(a) ?? Infinity) ? b : a));
      todo.delete(k);
      if (!cost.has(k)) break;
      const c = cells.get(k)!;
      for (const [a, b] of near(c.q, c.r)) {
        const t = at(a, b),
          kk = key(a, b),
          d = cost.get(k)! + toll.get(kk)!;
        if (t.wall && !(a === cq && b === cr)) continue;
        if (d < (cost.get(kk) ?? Infinity)) {
          cost.set(kk, d);
          from.set(kk, k);
        }
      }
    }
    // sull'isola il sentiero non arriva: va da torre a torre girando attorno, e la copia speculare passa dall'altra parte
    for (let k: string | undefined = M.isle ? key(8, 4) : key(cq, cr); k; k = from.get(k)) {
      const c = cells.get(k)!;
      put(c.q, c.r, { road: true, tile: M.path ?? 'terra' });
    }

    const clear = (c: MapCell) =>
      open(c.q, c.r) && !c.road && !c.wall && !c.site && !(M.isle && ISLE.some(([q, r]) => q === c.q && r === c.r));
    const grow = (start: MapCell, size: number, ok: (c: MapCell) => boolean) => {
      // macchia di esagoni vicini
      const blob = [start];
      while (blob.length < size) {
        const edge = blob
          .flatMap(c => near(c.q, c.r).map(([a, b]) => at(a, b)))
          .filter(c => !blob.includes(c) && ok(c));
        if (!edge.length) break;
        blob.push(of(edge));
      }
      return blob;
    };
    const half = [...cells.values()].filter(c => c.r < cr && clear(c));
    if (M.lake)
      grow(of(half.filter(c => c.r > 0)), int(...M.lake), c => c.r < cr && clear(c)).forEach(c =>
        put(c.q, c.r, { tile: M.liquid ?? 'acqua', wall: 'acqua' })
      );
    let spots = half.filter(clear);
    const { zone: soil } = M;
    if (soil) {
      const zone = grow(of(spots), int(5, 7), c => !c.road && c.r <= cr && c.q > 0);
      zone.forEach(c => put(c.q, c.r, { tile: soil }));
      spots = zone.filter(clear);
    }
    const want = int(...M.rocks);
    if (seed === 'classico')
      CLASSIC.forEach(([q, r]) => {
        if (clear(at(q, r))) put(q, r, { wall: 'roccia' });
      });
    else
      for (let i = 0; i < want && spots.length; i++) {
        const c = of(spots);
        put(c.q, c.r, { wall: 'roccia' });
        spots = spots.filter(o => o !== c && !o.wall && hexDist(o.q, o.r, c.q, c.r) > 1); // rocce staccate tra loro: ci si passa in mezzo
      }

    /* Buona se ci sono tutte le rocce e ogni esagono libero si raggiunge a piedi dalla torre */
    const free = [...cells.values()].filter(c => !c.wall),
      seen = new Set([key(0, 4)]),
      queue: Pair[] = [[0, 4]];
    while (queue.length)
      for (const [a, b] of near(...queue.pop()!))
        if (!at(a, b).wall && !seen.has(key(a, b))) {
          seen.add(key(a, b));
          queue.push([a, b]);
        }
    const rocks = [...cells.values()].filter(c => c.wall === 'roccia').length;
    if (
      (seen.size !== free.length - (M.isle ? ISLE.length : 0) || rocks < 2 * (seed === 'classico' ? 4 : M.rocks[0])) &&
      attempt < 200
    )
      continue;

    const [pa, pb, pc] = [rnd() * 6, rnd() * 6, rnd() * 6];
    for (const c of cells.values()) {
      // dettagli: diversi nelle due metà, non contano per le regole
      const { q, r } = c,
        tone = Math.sin(q * 0.9 + pa) + Math.sin(r * 1.1 + pb) + Math.sin((q + r) * 0.7 + pc),
        pick = rnd();
      const shore = near(q, r).some(([a, b]) => at(a, b).tile === 'acqua');
      c.shade =
        c.road || c.tile === 'acqua' || c.tile === 'lava'
          ? ''
          : tone > 0.8
            ? 'rgba(255,240,170,.14)'
            : tone < -0.8
              ? 'rgba(20,40,50,.16)'
              : '';
      c.x = (rnd() - 0.5) * 46;
      c.y = (rnd() - 0.5) * 26;
      c.petal = of(['#fff3d6', '#f0c94a', '#d9604c']);
      c.rock = int(1, 4);
      c.prop =
        c.wall !== 'roccia' || c.hp
          ? ''
          : of(
              c.tile === 'pietra'
                ? ['rock', 'cristallo', 'rock']
                : M.base === 'rosso'
                  ? ['cactus', 'rock', 'cactus']
                  : M.base === 'nero'
                    ? ['rock', 'cristallo', 'rock']
                    : M.base === 'bianco'
                      ? ['cristallo', 'rock', 'cristallo']
                      : ['rock', 'abete', 'rock', 'abete', 'rock']
            );
      c.decor =
        c.wall === 'roccia'
          ? ''
          : c.tile === 'lava'
            ? 'bolle'
            : c.tile === 'acqua'
              ? pick < 0.3
                ? 'ninfee'
                : 'onde'
              : c.tile === 'terra' || c.tile === 'pietra'
                ? pick < 0.3
                  ? 'sassi'
                  : ''
                : c.tile === 'rosso'
                  ? pick < 0.25
                    ? 'sterpi'
                    : pick < 0.4
                      ? 'sassi'
                      : ''
                  : c.tile === 'nero'
                    ? pick < 0.2
                      ? 'sassi'
                      : ''
                    : c.tile === 'bianco'
                      ? pick < 0.16
                        ? 'sassi'
                        : ''
                      : shore && pick < 0.5
                        ? 'canne'
                        : pick < 0.34
                          ? 'ciuffo'
                          : pick < 0.46
                            ? 'fiori'
                            : pick < 0.5
                              ? 'sassi'
                              : '';
    }
    return { type, name: T.maps[type], edge: M.edge, cells };
  }
}
