/* The match as a Durable Object: the room wired to the Cloudflare runtime. The sockets hibernate
   between one move and the next, the state lives in the object's SQLite, the clock wakes it up. */
import type { ClientMsg, ServerMsg } from '../src/shared/online.ts';
import type { SavedShield } from '../src/shared/storage.ts';
import { Room, type RoomRecord, type RoomWires } from './room.ts';

export interface Env {
  PARTITA: DurableObjectNamespace;
}

export class Partita implements DurableObject {
  private room: Room | null = null;
  private ctx: DurableObjectState;
  private wires: RoomWires = {
    send: (token, msg) => {
      for (const ws of this.ctx.getWebSockets(token)) this.send(ws, msg);
    },
    save: () => {
      /* la stanza si salva da sé appena nata: in quel momento non è ancora assegnata qui */
      if (this.room) void this.ctx.storage.put('stanza', this.room.record());
    },
    wake: when => {
      void this.ctx.storage.setAlarm(when);
    }
  };

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return reply({ t: 'error', msg: 'Serve una WebSocket.' }, 400);
      const token = url.searchParams.get('token') ?? '';
      const room = await this.ensure();
      if (!room.knows(token)) return reply({ t: 'error', msg: 'Gettone sconosciuto.' }, 403);
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1], [token]);
      this.send(pair[1], room.attach(token));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    if (request.method === 'POST' && url.pathname === '/create') {
      const body = (await read(request)) as { code?: string; token?: string; stemma?: SavedShield | null };
      if (!body.code || !body.token) return reply({ t: 'error', msg: 'Sfida incompleta.' }, 400);
      this.room = Room.create(this.wires, String(body.code), String(body.token), body.stemma ?? null);
      this.wires.save();
      return reply({ ok: true });
    }
    if (request.method === 'POST' && url.pathname === '/join') {
      const body = (await read(request)) as { token?: string; stemma?: SavedShield | null };
      if (!body.token) return reply({ t: 'error', msg: 'Gettone mancante.' }, 400);
      const room = await this.ensure();
      const wrong = room.join(String(body.token), body.stemma ?? null);
      if (wrong) return reply(wrong, 409);
      return reply({ ok: true });
    }
    return reply({ t: 'error', msg: "Qui non c'è nulla." }, 404);
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    /* l'oggetto può essersi svegliato adesso, dopo l'ibernazione: la stanza torna dallo storage */
    const room = await this.ensure();
    const token = this.tag(room, ws);
    if (!token) return;
    try {
      room.message(token, JSON.parse(String(message)) as ClientMsg);
    } catch {
      this.send(ws, { t: 'error', msg: 'Messaggio non capito.' });
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const room = await this.ensure();
    const token = this.tag(room, ws);
    if (token) room.detach(token);
  }

  async alarm(): Promise<void> {
    const room = await this.ensure();
    room.tick(Date.now());
  }

  /* Whose socket is this: this workerd has no getTag(), but the sockets accepted with a tag are
     found with it. The room knows the tokens; among those, the one whose set holds the socket. */
  private tag(room: Room, ws: WebSocket): string | null {
    for (const token of room.tokens()) if (this.ctx.getWebSockets(token).includes(ws)) return token;
    return null;
  }

  private send(ws: WebSocket, msg: ServerMsg): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* il socket se n'è andato: la stanza se ne accorge alla chiusura */
    }
  }

  private async ensure(): Promise<Room> {
    if (this.room) return this.room;
    const record = (await this.ctx.storage.get('stanza')) as RoomRecord | undefined;
    this.room = record ? Room.restore(this.wires, record) : Room.create(this.wires, 'persa', 'nessuno', null);
    return this.room;
  }
}

const read = (request: Request): Promise<unknown> => request.json().catch(() => null);

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
