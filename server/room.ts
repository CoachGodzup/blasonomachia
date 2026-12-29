/* The room of a match: the game, the clock, the two players. It knows nothing of the runtime:
   transport, storage and the wake-up call arrive as wires. In production the Durable Object supplies
   them, in the tests the in-memory ones. One room per JS realm: the engine holds one game at a time. */
import * as G from '../src/core/rules.ts';
import type { Company, Field, Side } from '../src/core/types.ts';
import { chiefFrom, isBeast, isForm, isTincture } from '../src/shared/guards.ts';
import { OLD_CREATURES } from '../src/shared/heraldry.ts';
import type { SavedShield } from '../src/shared/storage.ts';
import {
  CLOCK_BANK,
  CLOCK_INC,
  fromWire,
  toWire,
  type ClientMsg,
  type ServerMsg,
  type StepMsg,
  type WireClock,
  type WireState
} from '../src/shared/online.ts';

/** How the room reaches the world. */
export interface RoomWires {
  send(token: string, msg: ServerMsg): void;
  save(): void;
  wake(when: number): void;
  /** The room is gone for good, storage included. */
  drop(): void;
}

export interface RoomOptions {
  bank?: number;
  inc?: number;
}

/** What the room keeps in storage, to come back after a rest. */
export interface RoomRecord {
  phase: 'waiting' | 'playing' | 'over';
  code: string;
  tokenA: string;
  tokenB: string | null;
  case: Record<Side, Company>;
  stato: WireState | null;
  clock: WireClock | null;
  over: { winner: Side | null; why: string; reason: string } | null;
  born: number;
}

/** A day: a challenge nobody takes expires. */
const DAY = 24 * 60 * 60 * 1000;
/** A week: a finished match is kept for whoever comes back to see it, then it goes. */
const WEEK = 7 * DAY;

/* The house of whoever opens a challenge without a shield of their own (the twin of COMP in company.ts). */
const CASA_A = () =>
  G.company('Casa del Grifone', 'bipartito', [
    { bg: 'rosso', animal: 'oro', cre: 'leone' },
    { bg: 'oro', animal: 'rosso', cre: 'grifone' }
  ]);

/** A shield from a link, checked: the company it fields. The twin of this check is applyShield in
 * src/battle/main.ts — keep them alike. */
export function companyFromShield(o: SavedShield | null, side: Side): Company | null {
  if (!o || !isForm(o.forma) || !Array.isArray(o.campi)) return null;
  const fields: Field[] = [];
  for (let i = 0; i < G.FORMS[o.forma].fields; i++) {
    const c = o.campi[i] || {},
      nat = !!c.nat;
    if (!isTincture(c.sfondo) || (!nat && (!isTincture(c.animale) || c.animale === c.sfondo))) return null;
    fields.push({
      bg: c.sfondo,
      animal: nat || !isTincture(c.animale) ? null : c.animale,
      cre: isBeast(c.cre) ? c.cre : OLD_CREATURES[c.cre ?? ''] || 'leone',
      nat,
      donna: !!c.donna
    });
  }
  const raw = String(o.nome ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 24);
  const name = !raw ? `Squadra ${side === 'A' ? 1 : 2}` : /^casa(\s|$)/i.test(raw) ? raw : 'Casa ' + raw;
  return G.company(name, o.forma, fields, chiefFrom(o.capo));
}

export class Room {
  phase: 'waiting' | 'playing' | 'over' = 'waiting';
  readonly code: string;
  readonly tokenA: string;
  tokenB: string | null = null;
  clock: WireClock | null = null;
  over: { winner: Side | null; why: string; reason: string } | null = null;
  readonly born = Date.now();
  private case: Record<Side, Company>;
  private stato: WireState | null = null;
  private bank: number;
  private inc: number;
  private wires: RoomWires;
  private sideOfToken = new Map<string, Side>();
  private present = new Map<string, boolean>();

  private constructor(wires: RoomWires, code: string, tokenA: string, opts: RoomOptions) {
    this.wires = wires;
    this.code = code;
    this.tokenA = tokenA;
    this.bank = opts.bank ?? CLOCK_BANK;
    this.inc = opts.inc ?? CLOCK_INC;
    this.sideOfToken.set(tokenA, 'A');
    this.case = { A: CASA_A(), B: G.company('Squadra 2', 'semplice', []) };
  }

  /** A challenge opens: one shield, one token, and a day to be taken. */
  static create(
    wires: RoomWires,
    code: string,
    tokenA: string,
    stemma: SavedShield | null,
    opts: RoomOptions = {}
  ): Room {
    const room = new Room(wires, code, tokenA, opts);
    room.case.A = companyFromShield(stemma, 'A') ?? CASA_A();
    wires.wake(room.born + DAY);
    room.save();
    return room;
  }

  /** The room comes back from storage, and the engine with it. */
  static restore(wires: RoomWires, record: RoomRecord, opts: RoomOptions = {}): Room {
    const room = new Room(wires, record.code, record.tokenA, opts);
    room.phase = record.phase;
    room.tokenB = record.tokenB;
    room.case = record.case;
    room.stato = record.stato;
    room.clock = record.clock;
    room.over = record.over;
    if (record.tokenB) room.sideOfToken.set(record.tokenB, 'B');
    if (record.stato) {
      G.COMP.A = record.case.A;
      G.COMP.B = record.case.B;
      G.newGame(record.stato.seed);
      Object.assign(G.S, fromWire(record.stato));
    }
    return room;
  }

  record(): RoomRecord {
    return {
      phase: this.phase,
      code: this.code,
      tokenA: this.tokenA,
      tokenB: this.tokenB,
      case: this.case,
      stato: this.stato,
      clock: this.clock,
      over: this.over,
      born: this.born
    };
  }

  knows(token: string): boolean {
    return this.sideOfToken.has(token);
  }

  /** The tokens of the two players: the object finds out whose socket is speaking. */
  tokens(): string[] {
    return [...this.sideOfToken.keys()];
  }

  /** The second player arrives: the server picks the map, and the match begins. */
  join(tokenB: string, stemma: SavedShield | null): ServerMsg | null {
    if (this.phase !== 'waiting') return { t: 'error', msg: 'La sfida non è più aperta.' };
    this.tokenB = tokenB;
    this.sideOfToken.set(tokenB, 'B');
    this.case.B = companyFromShield(stemma, 'B') ?? G.opponentFromSeed(G.randomSeed());
    G.COMP.A = this.case.A;
    G.COMP.B = this.case.B;
    G.newGame(G.randomSeed());
    G.startRound(1);
    this.phase = 'playing';
    this.clock = { bank: { A: this.bank, B: this.bank }, inc: this.inc, turn: G.S.turn, at: Date.now() };
    this.wires.wake(this.clock.at + this.bank);
    this.wires.send(this.tokenA, this.syncFor('A'));
    this.save();
    return null;
  }

  /** A player's socket arrives, or comes back: everything they missed, in one message. */
  attach(token: string): ServerMsg {
    const side = this.sideOfToken.get(token);
    if (!side) return { t: 'error', msg: 'Sfida sconosciuta.' };
    if (!this.present.get(token)) this.tellOther(token, { t: 'back' });
    this.present.set(token, true);
    if (this.phase === 'waiting') return { t: 'waiting' };
    if (this.phase === 'over')
      return {
        t: 'end',
        winner: this.over?.winner ?? null,
        why: this.over?.why ?? '',
        reason: this.over?.reason ?? 'fine',
        stato: this.stato
      };
    return this.syncFor(side);
  }

  detach(token: string): void {
    if (!this.sideOfToken.has(token)) return;
    this.present.set(token, false);
    this.tellOther(token, { t: 'away' });
  }

  message(token: string, msg: ClientMsg): void {
    const side = this.sideOfToken.get(token);
    if (!side) return void this.wires.send(token, { t: 'error', msg: 'Sfida sconosciuta.' });
    if (msg.t === 'resign') return this.finish(G.sideOf(side), 'La casata ha rinunciato alla battaglia.', 'resa');
    if (this.phase !== 'playing') return void this.wires.send(token, { t: 'error', msg: 'La sfida non è in gioco.' });
    if (G.S.turn !== side) return void this.wires.send(token, { t: 'error', msg: 'Non è il tuo turno.' });
    if (msg.t !== 'act') return;
    if (!this.apply(msg.steps, side)) return void this.wires.send(token, this.syncFor(side));
    this.settle();
    if (this.phase === 'playing') {
      this.broad({ t: 'act', by: side, steps: msg.steps });
      this.broad({ t: 'clock', clock: this.clock! });
    }
    if (G.S.over) {
      this.finish(G.S.over === 'win' ? 'A' : G.S.over === 'lose' ? 'B' : null, G.S.why, 'campo');
      return;
    }
    this.save();
  }

  /** The wake-up: a clock that ran out, a challenge nobody took, an old match that goes. */
  tick(now: number): void {
    if (this.phase === 'waiting') {
      if (now - this.born > DAY) {
        this.phase = 'over';
        this.over = { winner: null, why: 'La sfida è scaduta senza un secondo giocatore.', reason: 'scaduta' };
        this.wires.send(this.tokenA, { t: 'end', winner: null, why: this.over.why, reason: 'scaduta', stato: null });
        this.wires.drop();
      }
      return;
    }
    if (this.phase === 'playing' && this.clock) {
      const turn = this.clock.turn;
      if (!turn) return;
      const deadline = this.clock.at + this.clock.bank[turn];
      if (now >= deadline) {
        this.clock.bank[turn] = 0;
        this.finish(G.sideOf(turn), 'Il tempo è finito.', 'tempo');
      } else this.wires.wake(deadline);
    }
    if (this.phase === 'over' && now - this.born > WEEK) this.wires.drop();
  }

  private syncFor(you: Side): ServerMsg {
    return {
      t: 'sync',
      engine: G.ENGINE_VERSION,
      you,
      code: this.code,
      case: this.case,
      stato: toWire(G.S),
      clock: this.clock!
    };
  }

  private tellOther(token: string, msg: ServerMsg): void {
    for (const other of this.sideOfToken.keys()) if (other !== token) this.wires.send(other, msg);
  }

  private broad(msg: ServerMsg): void {
    for (const token of this.sideOfToken.keys()) this.wires.send(token, msg);
  }

  /* One committed move, replayed on the engine of the room: if any step is not allowed, or trips the
     engine, the move never happened. What was already done is rolled back from the snapshot. */
  private apply(steps: StepMsg[], side: Side): boolean {
    if (!Array.isArray(steps) || steps.length < 1 || steps.length > 10) return false;
    const before = toWire(G.S);
    let ok = true;
    try {
      for (const s of steps) {
        const u = 'id' in s ? G.unitById(s.id) : null;
        if (!u || u.side !== side || u.done) {
          ok = false;
          break;
        }
        if (s.k === 'sel') {
          const a = G.activeUnit();
          if (a && a !== u && (a.moved || a.attacked)) {
            ok = false;
            break;
          }
          G.select(u);
        } else if (G.S.active !== u.id) {
          ok = false;
          break;
        } else if (s.k === 'mov') {
          if (u.attacked && !G.C(u).fugge) {
            ok = false;
            break;
          }
          const step = G.reachable(u).get(G.key(s.q, s.r));
          if (!step || step.d < 1) {
            ok = false;
            break;
          }
          G.move(u, s.q, s.r, step.d);
        } else if (s.k === 'atk') {
          if (u.attacked) {
            ok = false;
            break;
          }
          const e = G.unitById(s.tgt);
          if (!e || !G.targetsOf(u).includes(e)) {
            ok = false;
            break;
          }
          G.attack(u, e);
        } else if (s.k === 'mag') {
          if (u.attacked || !G.canCast(u, s.bg) || !G.cast(u, s.bg, s.tgt)) {
            ok = false;
            break;
          }
        } else {
          G.endMove(u);
        }
        if (G.S.over) break;
      }
      if (ok && !G.S.over && steps[steps.length - 1].k !== 'end') ok = false;
    } catch {
      ok = false; /* una mossa che fa inciampare il motore non è una mossa */
    }
    if (!ok) Object.assign(G.S, fromWire(before));
    return ok;
  }

  /* After a move: the mover's clock is charged for the time spent, plus the increment back. */
  private settle(): void {
    const c = this.clock;
    if (!c) return;
    const turn = c.turn;
    if (!turn) return;
    const now = Date.now(),
      left = c.bank[turn] - (now - c.at);
    if (left <= 0) {
      c.bank[turn] = 0;
      return this.finish(G.sideOf(turn), 'Il tempo è finito.', 'tempo');
    }
    c.bank[turn] = left + this.inc;
    c.turn = G.S.turn;
    c.at = now;
    this.wires.wake(c.at + c.bank[c.turn]);
  }

  private finish(winner: Side | null, why: string, reason: string): void {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.over = { winner, why, reason };
    this.clock = this.clock ? { ...this.clock, turn: null } : null;
    this.broad({ t: 'end', winner, why, reason, stato: toWire(G.S) });
    /* la partita finita si tiene una settimana, per chi torna a vederla: poi la sveglia la porta via */
    this.wires.wake(Math.max(this.born + WEEK, Date.now()));
    this.save();
  }

  private save(): void {
    if (this.phase !== 'waiting') this.stato = toWire(G.S);
    this.wires.save();
  }
}
