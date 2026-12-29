/* The worker: it makes the challenges and takes everyone to their match. Nothing else. */
import { ENGINE_VERSION } from '../src/core/game.ts';
import { newCode, newToken } from '../src/shared/online.ts';
import type { SavedShield } from '../src/shared/storage.ts';
import { Partita, type Env } from './partita.ts';

export { Partita };

/* The page is served elsewhere (GitHub Pages): the challenges come from another origin. */
const CORS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type'
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...CORS } });

const stub = (env: Env, code: string) => env.PARTITA.get(env.PARTITA.idFromName(code));

const inside = (path: string, body: unknown) =>
  new Request('https://dentro' + path, { method: 'POST', body: JSON.stringify(body) });

/** The shield of a request, if any and if small: a shield is a few hundred bytes. */
async function readStemma(request: Request): Promise<SavedShield | null> {
  if ((Number(request.headers.get('content-length')) || 1e9) > 4096) return null;
  try {
    const body = (await request.json()) as { stemma?: SavedShield | null } | null;
    return body?.stemma ?? null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === '/health') return json({ ok: true, engine: ENGINE_VERSION });
    if (url.pathname === '/api/nuova' && request.method === 'POST') {
      const stemma = await readStemma(request),
        code = newCode(),
        token = newToken();
      const made = await stub(env, code).fetch(inside('/create', { code, token, stemma }));
      if (!made.ok) return json({ error: 'La sfida non si è creata.' }, 500);
      return json({ code, token });
    }
    const sfida = url.pathname.match(/^\/api\/sfida\/([a-z0-9]{1,32})$/);
    if (sfida && request.method === 'POST') {
      const stemma = await readStemma(request),
        token = newToken();
      const joined = await stub(env, sfida[1]).fetch(inside('/join', { token, stemma }));
      if (joined.status === 409) return json({ error: 'La sfida non è più aperta.' }, 409);
      if (!joined.ok) return json({ error: 'Sfida sconosciuta.' }, 404);
      return json({ token });
    }
    if (url.pathname === '/ws' && request.method === 'GET') {
      const code = url.searchParams.get('sfida') ?? '';
      if (!/^[a-z0-9]{1,32}$/.test(code)) return json({ error: 'Sfida sconosciuta.' }, 404);
      return stub(env, code).fetch(request);
    }
    return json({ error: "Qui non c'è nulla." }, 404);
  }
};
