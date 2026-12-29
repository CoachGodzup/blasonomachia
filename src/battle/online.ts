/* The online match from the page side: the challenge link, the socket, the clock. The rules never
   change: the server owns the game and sends it back, and the page replays what the opponent does
   through the same functions it uses for its own moves. */
import type { Side } from '../core/types.ts';
import { type ServerMsg, type StepMsg, type WireClock } from '../shared/online.ts';
import { esc } from '../shared/dom.ts';
import type { SavedShield } from '../shared/storage.ts';
import { hashParam, setAddress } from '../shared/storage.ts';

/** What the page provides: the shield to field, and what to do with what arrives. */
export interface PageHooks {
  shield(): SavedShield | null;
  onSync(msg: Extract<ServerMsg, { t: 'sync' }>): void;
  onAct(by: Side, steps: StepMsg[]): void;
  onEnd(msg: Extract<ServerMsg, { t: 'end' }>): void;
  onNote(kind: 'away' | 'back'): void;
}

/* The address of the server: wrangler dev while developing; once deployed, the address it prints
   goes here. A different one can be forced with #server=… in the address. */
const server = () =>
  hashParam('server') ?? (import.meta.env.DEV ? 'http://localhost:8787' : 'https://blasonomachia-online.workers.dev');

let ws: WebSocket | null = null;
let clock: WireClock | null = null;
let hooks: PageHooks | null = null;
let token = '';
let mySide: Side | null = null;
let code = '';
let done = false;
let clockOn = false;
const late: string[] = []; /* what could not be sent: it goes out when the socket comes back */

/** The link that opens the challenge. */
export const inviteLink = () => location.origin + location.pathname + '#sfida=' + code;

/** With #sfida=… in the address the page becomes an online battle: a new challenge, or one to take. */
export async function boot(theHooks: PageHooks): Promise<void> {
  hooks = theHooks;
  code = hashParam('sfida') ?? '';
  if (!code) return;
  panel('Preparo la sfida…');
  try {
    if (code === 'nuova') {
      const made = await post('/api/nuova', { stemma: theHooks.shield() });
      code = String(made.code);
      token = String(made.token);
      remember();
      setAddress('#sfida=' + code);
    } else {
      token = recall() ?? String((await post('/api/sfida/' + code, { stemma: theHooks.shield() })).token);
      remember();
    }
  } catch {
    panel('Il server della sfida non risponde. Mentre sviluppi lo accendi con <code>npm run serve</code>.');
    return;
  }
  connect();
}

/** A challenge from the menu: returns the code to link. */
export async function startChallenge(shield: SavedShield | null): Promise<string> {
  const made = await post('/api/nuova', { stemma: shield });
  return String(made.code);
}

export const sendAct = (steps: StepMsg[]) => out(JSON.stringify({ t: 'act', steps }));

export const resign = () => out(JSON.stringify({ t: 'resign' }));

/** Out for good: the socket closes and nobody reconnects. */
export const leave = () => {
  done = true;
  ws?.close();
};

function out(msg: string): void {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(msg);
  else if (!done) late.push(msg);
}

function connect(): void {
  const base = server().replace(/^http/, 'ws');
  ws = new WebSocket(base + '/ws?sfida=' + encodeURIComponent(code) + '&token=' + encodeURIComponent(token));
  ws.onopen = () => {
    while (late.length && ws && ws.readyState === WebSocket.OPEN) ws.send(late.shift()!);
  };
  ws.onmessage = e => {
    const msg = JSON.parse(String(e.data)) as ServerMsg;
    if (msg.t === 'sync') {
      mySide = msg.you;
      clock = msg.clock;
      hidePanel();
      startClock();
      hooks?.onSync(msg);
    } else if (msg.t === 'act') hooks?.onAct(msg.by, msg.steps);
    else if (msg.t === 'clock') clock = msg.clock;
    else if (msg.t === 'end') {
      done = true;
      hidePanel();
      hooks?.onEnd(msg);
    } else if (msg.t === 'waiting')
      panel(
        'Sfida pronta: passa il link a chi vuoi sfidare.<br>' +
          `<input readonly id="inviteLink" value="${esc(inviteLink())}" aria-label="Link della sfida">` +
          '<button type="button" class="chunk gold" id="inviteCopy">Copia il link</button><br>' +
          'In attesa dell\u2019avversario…'
      );
    else if (msg.t === 'away') hooks?.onNote('away');
    else if (msg.t === 'back') hooks?.onNote('back');
    else if (msg.t === 'error') panel(esc(msg.msg));
  };
  ws.onclose = () => {
    if (done) return;
    panel('Connessione persa: riprovo tra poco…');
    setTimeout(connect, 2000);
  };
}

/* The two banks of time, under the Fine mossa button. */
function startClock(): void {
  if (clockOn) return;
  clockOn = true;
  const span = document.createElement('span');
  span.id = 'onlineClock';
  span.className = 'chunk clock';
  span.title = 'Il tempo di gioco: prima il tuo, poi quello dell\u2019avversario';
  document.querySelector('.side-btns')?.append(span);
  const left = (side: Side) =>
    clock && clock.turn === side ? clock.bank[side] - (Date.now() - clock.at) : (clock?.bank[side] ?? 0);
  const text = (ms: number) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  window.setInterval(() => {
    if (!clock || !mySide) return;
    const foe: Side = mySide === 'A' ? 'B' : 'A';
    span.textContent = clock.turn
      ? `${text(left(mySide))} · ${text(left(foe))}`
      : `${text(clock.bank.A)} · ${text(clock.bank.B)}`;
    span.classList.toggle('low', clock.turn === mySide && left(mySide) < 30_000);
  }, 250);
}

/* The waiting window: same look as the end of the game, only while it is needed. */
let panelEl: HTMLElement | null = null;

function panel(html: string): void {
  if (!panelEl) {
    panelEl = document.createElement('div');
    panelEl.className = 'overlay';
    panelEl.id = 'onlinePanel';
    const card = document.createElement('div');
    card.className = 'cornice ov-card';
    panelEl.append(card);
    panelEl.addEventListener('click', e => {
      const copy = (e.target as HTMLElement).closest('#inviteCopy');
      if (!copy) return;
      const input = panelEl?.querySelector<HTMLInputElement>('#inviteLink');
      input?.select();
      void navigator.clipboard?.writeText(input?.value ?? '').then(
        () => (copy.textContent = 'Copiato'),
        () => (input?.focus(), undefined)
      );
    });
    document.body.append(panelEl);
  }
  panelEl.querySelector('.ov-card')!.innerHTML =
    `<h2 class="titolo">Sfida via link</h2><p class="online-txt">${html}</p>`;
}

function hidePanel(): void {
  panelEl?.remove();
  panelEl = null;
}

const remember = () => {
  try {
    sessionStorage.setItem('sfida:' + code, token);
  } catch {
    /* la navigazione privata rifiuta: al ritorno si rientra come spettatore */
  }
};

const recall = (): string | null => {
  try {
    return sessionStorage.getItem('sfida:' + code);
  } catch {
    return null;
  }
};

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(server() + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(await r.text());
  return (await r.json()) as Record<string, unknown>;
}
