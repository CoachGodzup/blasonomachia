/* La scopa dei segreti: i modelli riconoscono i segreti veri, lasciano in pace il codice del gioco,
   e la dichiarazione 'segreto-ok' scusa un falso positivo alla volta. I campioni qui sotto sono
   finti, e dichiarati. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileVietato, rigaSospetta, scopaTesto } from '../../tools/segreti.mjs';

test('i modelli riconoscono i segreti veri', () => {
  // segreto-ok: campione finto
  assert.ok(rigaSospetta("const chiave = 'sk-prova0123456789abcdef'").includes('chiave a servizio'));
  // segreto-ok: campione finto
  assert.ok(rigaSospetta('AKIAIOSFODNN7EXAMPLE').includes('chiave AWS'));
  // segreto-ok: campione finto
  assert.ok(rigaSospetta('ghp_0123456789abcdefghijklmnopqrstuvwxyzAB').includes('gettone GitHub'));
  // segreto-ok: campione finto
  assert.ok(rigaSospetta('-----BEGIN RSA PRIVATE KEY-----').includes('chiave privata'));
  // segreto-ok: campione finto
  assert.ok(rigaSospetta("api_key: 'valore-molto-lungo'").includes('segreto nel codice'));
  // segreto-ok: campione finto
  assert.ok(rigaSospetta('const VITE_SECRET_KEY = qualunque').includes('variabile VITE_ con nome da segreto'));
});

test('il codice del gioco resta in pace', () => {
  assert.deepEqual(rigaSospetta('const token = newToken();'), []);
  assert.deepEqual(rigaSospetta("token: 'ga'"), []); /* corto: i gettoni di prova dei test */
  assert.deepEqual(rigaSospetta("COMP.A = company('Casa del Grifone', 'bipartito', [])"), []);
  assert.deepEqual(rigaSospetta('const seed = randomSeed();'), []);
  assert.deepEqual(rigaSospetta("msg: 'Gettone sconosciuto.'"), []);
});

test('i file dei segreti non salgono, le mappe sì', () => {
  assert.ok(fileVietato('.env'));
  assert.ok(fileVietato('.env.production'));
  assert.ok(fileVietato('.dev.vars'));
  assert.ok(fileVietato('.dev.vars.staging')); /* il file d'ambiente di wrangler: anche lui è territorio */
  assert.ok(fileVietato('cartella/.dev.vars'));
  assert.ok(fileVietato('chiavi/prova.pem'));
  assert.ok(fileVietato('id_rsa'));
  assert.ok(!fileVietato('.env.example'));
  assert.ok(!fileVietato('.dev.vars.example'));
  assert.ok(!fileVietato('src/core/game.ts'));
  assert.ok(!fileVietato('server/wrangler.jsonc'));
});

test("la dichiarazione 'segreto-ok' scusa la riga dopo, una volta sola", () => {
  // segreto-ok: campione finto, dentro la stringa di prova
  const testo = [
    'const a = 1;',
    '// segreto-ok: prova',
    "chiave = 'valore-di-prova'",
    // segreto-ok: campione finto, la seconda riga della prova
    "chiave2 = 'altro-valore-lungo'"
  ].join('\n');
  const trovati = scopaTesto('prova.ts', testo);
  assert.equal(trovati.length, 1); /* la prima è scusata, la seconda no */
  assert.match(trovati[0], /^prova\.ts:4: segreto nel codice$/);
});

test('la dichiarazione non scusa la propria riga', () => {
  /* il campione si costruisce al volo, così la riga sorgente non lo contiene intero */
  const [nome, valore] = ['chiave', 'valore-di-prova-lungo'];
  const riga = `${nome} = '${valore}' // segreto-ok`;
  const trovati = scopaTesto('a.ts', riga);
  assert.equal(trovati.length, 1); /* un segreto sulla riga della dichiarazione resta un segreto */
  assert.match(trovati[0], /^a\.ts:1: segreto nel codice$/);
});
