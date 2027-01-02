/* Shared types of the rules. Ids are Italian on purpose: they are saved inside shared shields and name the asset files. */
export type Side = 'A' | 'B';
export type Tincture = 'oro' | 'argento' | 'rosso' | 'azzurro' | 'nero' | 'verde';
export type FormId = 'semplice' | 'bipartito' | 'quadripartito';
export type Role = 'terra' | 'volo' | 'tiro' | 'torre';
export type BeastId =
  | 'leone'
  | 'cinghiale'
  | 'cavallo'
  | 'gigante'
  | 'aquila'
  | 'grifone'
  | 'angelo'
  | 'viverna'
  | 'arciere'
  | 'centauro'
  | 'fuciliere'
  | 'bombarda';
export type CreatureId = BeastId | 'torre';
export type ChiefId = 'spada' | 'aquila' | 'croce' | 'cannone' | 'api' | 'arco' | 'spinta' | 'luna' | 'giglio';

/** Offset coordinates (odd-r) as a pair and as an object. */
export type Pair = [q: number, r: number];
export interface Hex {
  q: number;
  r: number;
}
export interface Cube {
  x: number;
  y: number;
  z: number;
}
export interface Point {
  x: number;
  y: number;
}
export interface Step extends Hex {
  /** Steps walked to get here. */
  d: number;
}

export interface CreatureSpec {
  ruolo: Role;
  cuori: number;
  danno: number;
  vel: number;
  /** Damage of a shooter against an adjacent enemy. */
  vicino?: number;
  range?: number;
  /** Closest distance it can shoot at: nearer than this it neither strikes nor answers. */
  minima?: number;
  /** Hexes the target is pushed by; with `rincorsa` only after two steps. */
  spinge?: number;
  rincorsa?: boolean;
  /** Extra damage after two steps. */
  assalto?: number;
  /** Where it ends a move in which it has walked, the adjacent enemies cannot move at their next move. */
  ruggito?: boolean;
  /** Cannot be moved by anyone. */
  fermo?: boolean;
  /** Never strikes: where its move ends, its damage and its push land on every enemy next to it. */
  terremoto?: boolean;
  fly?: boolean;
  /** Steps always left to run away after hitting. */
  fugge?: number;
  distrae?: boolean;
  /** Extra damage to the towers. */
  picchiata?: number;
  /** At the end of its move, damage taken away from the next blow on each friend next to it. */
  protegge?: number;
  pietrifica?: boolean;
  /** Aims at any hex, and throws back by this many hexes whoever is around it, friends too, without hurting them. */
  sparpaglia?: number;
  ricarica?: boolean;
}

export interface ChiefSpec {
  lama?: number;
  passi?: number;
  cura?: number;
  scoppio?: number;
  ogni?: number;
  recluta?: number;
  mira?: number;
  spinta?: number;
  /** Damage of a collision with the edge wall, instead of the usual one. */
  bordo?: number;
  /** Share of the damage dealt that heals the attacker. */
  sorso?: number;
  mana?: number;
}

/** What a spark does when it goes off. */
export interface SparkEffect {
  /** Rounds the hex under the struck enemy burns. */
  brucia?: number;
  danno?: number;
  /** Hexes of push, from afar too. */
  spinta?: number;
  radica?: boolean;
  /** Damage taken away from the first blow received. */
  para?: number;
  /** Health recovered at the start of a round, once wounded. */
  cura?: number;
}

export type SpellKind = 'zona' | 'amico' | 'nemico' | 'linea';
/** Every list has three values, for strength 1, 2 and 3. */
export interface SpellSpec {
  kind: SpellKind;
  fx: FxKind;
  /** Defensive spell. */
  dif?: boolean;
  /** Hexes around the target, damage, healing... each spell uses its own. */
  raggio?: number[];
  dura?: number[];
  cura?: number[];
  vicini?: number[];
  danno?: number[];
  /** Rounds the fire lasts. */
  brucia?: number[];
  lung?: number[];
  spinta?: number[];
  voragine?: number[];
  alberi?: number[];
  morso?: number[];
}
export interface KnownSpell {
  bg: Tincture;
  forza: number;
  costo: number;
}
export interface SpellTarget extends Hex {
  /** Direction of a line spell, 0 to 5. */
  dir?: number;
}

/** One field of a shield: background, figure colour (`null` when natural) and creature. */
export interface Field {
  bg: Tincture;
  animal: Tincture | null;
  cre: BeastId;
  nat?: boolean;
  /** Giantess: only the drawing changes. */
  donna?: boolean;
}
export interface Company {
  name: string;
  forma: FormId;
  fields: Field[];
  capo: ChiefId | null;
}

export type Terrain = 'verde' | 'terra' | 'rosso' | 'pietra' | 'nero' | 'bianco' | 'acqua' | 'lava';
export type Wall = 'roccia' | 'acqua' | 'voragine';
export type SiteId = 'tempio' | 'vedetta';
export type Edge = 'vuoto' | 'muro';
export type MapId = 'rocche' | 'cava' | 'lande' | 'laghi' | 'lago' | 'ossidiana' | 'neve';
export interface MapCell extends Hex {
  tile: Terrain;
  wall?: Wall | null;
  road: boolean;
  site?: SiteId;
  /** Grown by Living Wood: fire and earthquakes fell it. */
  tree?: boolean;
  /** Last round of a chasm. */
  until?: number;
  /* Decoration only */
  shade?: string;
  x?: number;
  y?: number;
  petal?: string;
  rock?: number;
  prop?: string;
  decor?: string;
}
export interface GameMap {
  type: string;
  name: string;
  edge: Edge;
  cells: Map<string, MapCell>;
}

export interface Unit extends Hex {
  id: number;
  side: Side;
  cre: CreatureId;
  donna?: boolean;
  tower: boolean;
  /** Tincture of the figure, `null` when natural. */
  tid: Tincture | null;
  /** The spark still to be used. */
  spark: Tincture | null;
  recruit: boolean;
  hp: number;
  maxHp: number;
  vel: number;
  danno: number;
  vicino: number;
  lama: number;
  moved: number;
  attacked: boolean;
  done: boolean;
  answered: boolean;
  stunned: boolean;
  reload: boolean;
  awake: boolean;
  idle: '' | 'pietra' | 'ricarica';
  from: Hex | null;
  stomped: boolean;
  /** A recruit cannot be hit until the next round. */
  novice?: boolean;
  rooted?: boolean;
  rootedRound?: number;
  /** Just pushed: the page makes it slide instead of hop, after this many ms. */
  slid?: number;
  /** Damage the angel's shield takes away from the next blow. */
  aegis?: number;
}

export interface Zone {
  kind: 'cupola' | 'rogo';
  side: Side;
  cells: Pair[];
  until: number;
}

export type Result = 'win' | 'lose' | 'draw';
export interface GameState {
  seed: string;
  map: GameMap;
  first: Side;
  round: number;
  turn: Side;
  active: number | null;
  units: Unit[];
  over: Result | null;
  why: string;
  late: boolean;
  mana: Record<Side, number>;
  zones: Zone[];
}

/** Where a pushed unit ends up. */
export interface Shove {
  land: Hex | null;
  rock: boolean;
  edge: boolean;
  fall: boolean;
  drown: boolean;
  pit: boolean;
  lava?: boolean;
  crash: Unit | null;
  /** Damage of the collision. */
  bump: number;
}
/** Somebody thrown back by a blow on someone else. */
export interface Flung {
  foe: Unit;
  /** `lost` is what the throw alone takes away. */
  o: Shove & { lost: number; kill: boolean };
}
/** Everything an attack does, worked out without doing it. */
export interface Outcome extends Shove {
  dmg: number;
  far: boolean;
  kill: boolean;
  /** The target strikes back; `ret` is what it takes away. */
  answer: boolean;
  ret: number;
  /** Health the attacker gets back, after the answer. */
  heal: number;
  stun: boolean;
  mute: boolean;
  ward: boolean;
  lost: number;
  near: Unit[];
  blast: number;
  /** Thrown back by the shot, around the target. */
  flung: Flung[];
  /** What the attacker's spark does, and whether it is spent. */
  burn: boolean;
  root: boolean;
  spark: boolean;
}

export interface Plan {
  u: Unit;
  dest: Step;
  target: Unit | null;
  /** An empty hex to shoot at, instead of a target. */
  aim?: Hex;
  /** A spell to cast before anything else: then the side plans again. */
  spell?: { bg: Tincture; forza: number; tgt: SpellTarget } | null;
  score: number;
}

export type FxKind = Exclude<Tincture, 'oro' | 'argento'> | 'cura' | 'scudo' | 'ko' | 'colpo' | 'ruggito' | 'terremoto';
export type FloatKind = 'heal' | 'dmg' | 'ward';
/** What the page plugs into the rules: log, sounds and animations. */
export interface Hooks {
  log(side: Side | 'sys', html: string, cls?: string): void;
  float(u: Unit, text: string, kind: FloatKind, wait?: number): void;
  fx(at: Hex, kind: FxKind, wait?: number, quiet?: boolean): void;
  clash(att: Unit, def: Unit | Hex, far: boolean): void;
  step(u: Unit): void;
  banner(text: string, bg: Tincture): void;
}
