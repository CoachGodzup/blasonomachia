# Regole di lavoro

## Branch

- `develop` raccoglie tutto il lavoro non ancora rilasciato: i nuovi branch partono da lì e le PR puntano lì.
- `main` riceve solo i rilasci: ogni push pubblica il sito su GitHub Pages.

## Test

- Prima di ogni push: `npm run check` (lint, Prettier, test unitari). Lo lancia da solo l'hook `.githooks/pre-push`, installato da `npm install`.
- Prima di ogni PR: tutti i test. `npm run pr` li esegue e, se passano, apre la PR verso `develop`.
- Una regola o una funzione nuova arriva con il suo test unitario, in `tests/unit/`.
- I browser dei test partono sempre muti (`--mute-audio`), anche negli script usa e getta.
