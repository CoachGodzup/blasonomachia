/* I segreti restano fuori: questa scopa cerca chiavi, gettoni e password pronti a salire, e
   rifiuta i file che non partono mai (.env e i suoi, .dev.vars e i suoi, *.pem).
   Uso:  node tools/segreti.mjs --scena     la differenza pronta al commit (la usa l'hook)
         node tools/segreti.mjs file…       i file dati
         node tools/segreti.mjs             il repository tracciato e il sito costruito (dist/)
   Un falso positivo si dichiara nel codice: una riga con 'segreto-ok' scusa quella dopo — ma la
   riga della dichiarazione viene spazzata anche lei, non si scusa da sola. Limiti noti: i valori
   senza virgolette sfuggono al modello del 'segreto nel codice' (e i file che li portano hanno il
   nome che sa di env o di vars, e il nome basta a fermarli), e in scena un binario nuovo non si
   legge: solo il nome si può fermare, il contenuto no. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/* File che non salgono mai: i segreti stanno in .env e .dev.vars, mai nel repo */
const FILE_VIETATI = [/^\.env(\..+)?$/i, /\.dev\.vars(\..+)?$/i, /\.pem$/i, /(^|\/)id_rsa/i, /^credentials/i];
/* La mappa si committa: il territorio no */
const ESEMPIO = /\.example$/;

/* Cosa cercare nelle righe */
const MODELLI = [
  ['chiave privata', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['chiave AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['gettone GitHub', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ['chiave a servizio', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['chiave Slack', /\bxox[bap]-[A-Za-z0-9-]{10,}\b/],
  ['chiave Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  [
    'segreto nel codice',
    /\b(api[_-]?key|apikey|secret|segreto|chiave|password|passwd|pwd|token)[\w-]*\s*[:=]\s*['"][^'"]{8,}['"]/i
  ],
  ['variabile VITE_ con nome da segreto', /\bVITE_[A-Z0-9_]*(SECRET|KEY|TOKEN|PASSWORD|PWD)\b/]
];

export const rigaSospetta = riga => MODELLI.filter(([, re]) => re.test(riga)).map(([nome]) => nome);

export const fileVietato = percorso => {
  const base = (percorso.split('/').pop() ?? '').replace(/\\/g, '/');
  return !ESEMPIO.test(base) && FILE_VIETATI.some(re => re.test(base));
};

/** Un testo intero, riga per riga: i sospetti come "file:riga: modello". */
export function scopaTesto(file, testo) {
  const trovati = [];
  let scusa = false;
  testo.split('\n').forEach((riga, i) => {
    const dichiara = /segreto-ok/.test(riga);
    /* la dichiarazione scusa la riga dopo, non la propria: la sua riga si spazza anche lei */
    if (dichiara || !scusa) for (const nome of rigaSospetta(riga)) trovati.push(`${file}:${i + 1}: ${nome}`);
    scusa = dichiara;
  });
  return trovati;
}

/** La differenza pronta al commit: i file vietati e le righe aggiunte. */
function scopaScena() {
  const trovati = [];
  const nomi = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  for (const nome of nomi)
    if (fileVietato(nome))
      trovati.push(`${nome}: file che non sale mai — i segreti stanno in .env e .dev.vars, mai nel repo`);
  const diff = execFileSync('git', ['diff', '--cached'], { encoding: 'utf8' });
  let file = '',
    riga = 0,
    scusa = false;
  for (const linea of diff.split('\n')) {
    if (linea.startsWith('+++ b/')) {
      file = linea.slice(6);
      continue;
    }
    const hunk = linea.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (hunk) {
      riga = +hunk[1] - 1;
      scusa = false;
      continue;
    }
    if (!file || linea.startsWith('-') || linea.startsWith('\\')) continue;
    if (linea.startsWith('+')) {
      const testo = linea.slice(1),
        dichiara = /segreto-ok/.test(testo);
      if (dichiara || !scusa) for (const nome of rigaSospetta(testo)) trovati.push(`${file}:${riga + 1}: ${nome}`);
      scusa = dichiara;
    }
    riga++;
  }
  return trovati;
}

const TESTO = /\.(ts|mjs|js|cjs|html|css|json|jsonc|md|sh|py|ya?ml|toml)$/i;

/** Un albero, con i soli file di testo. */
function cammina(dir) {
  const out = [];
  for (const voce of readdirSync(dir)) {
    const pieno = join(dir, voce);
    if (statSync(pieno).isDirectory()) out.push(...cammina(pieno));
    else if (TESTO.test(pieno)) out.push(pieno);
  }
  return out;
}

/** Il repository tracciato, più il sito costruito quando c'è: i segreti non escono da nessuna porta. */
function scopaTutto() {
  const trovati = [];
  const tracciati = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const libri = existsSync('dist') ? cammina('dist') : [];
  for (const file of [...tracciati, ...libri]) {
    if (fileVietato(file)) {
      trovati.push(`${file}: file che non sale mai — i segreti stanno in .env e .dev.vars, mai nel repo`);
      continue;
    }
    if (!TESTO.test(file)) continue;
    try {
      trovati.push(...scopaTesto(file, readFileSync(file, 'utf8')));
    } catch {
      trovati.push(`${file}: illeggibile`);
    }
  }
  return trovati;
}

function main() {
  const args = process.argv.slice(2);
  const dove =
    args[0] === '--scena'
      ? 'la differenza in scena'
      : args.length
        ? 'i file dati'
        : 'il repository e il sito costruito';
  const trovati =
    args[0] === '--scena'
      ? scopaScena()
      : args.length
        ? args.flatMap(file => {
            if (fileVietato(file)) return [`${file}: file che non sale mai`];
            try {
              return scopaTesto(file, readFileSync(file, 'utf8'));
            } catch {
              return [`${file}: illeggibile`];
            }
          })
        : scopaTutto();
  if (trovati.length) {
    for (const riga of trovati) console.error('segreto? ' + riga);
    console.error('I segreti stanno in .env e .dev.vars (la mappa è .env.example), mai nel repo.');
    console.error("Un falso positivo si dichiara nel codice: una riga con 'segreto-ok' scusa quella dopo.");
    process.exit(1);
  }
  console.log('segreti: nessuno, in ' + dove);
}

const daSolo = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (daSolo) main();
