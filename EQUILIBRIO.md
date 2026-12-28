# Blasonomachia — Equilibrio

Misure del 23 dicembre 2026. Le regole sono in [`DESIGN.md`](DESIGN.md) e in [`src/core/`](src/core).

## Metodo

`node tools/balance.mjs 400` fa giocare l'IA contro sé stessa, a piena forza, con le regole vere. Ogni sfida si gioca a lati invertiti, con 400 partite per voce. **50 = pari**: l'obiettivo è tra 45 e 55, si tollera tra 40 e 60. Differenze di 2-3 punti sono rumore.

Vale per l'IA, non per le persone: l'IA sfrutta poco le difese, quindi i valori vanno confermati giocando.

## Creature

«In squadra» è la creatura in metà di uno scudo bipartito; «tre uguali» è la creatura sullo scudo semplice.

| Creatura | In squadra | Tre uguali |
|---|---:|---:|
| Leone | 48,3 | 43,5 |
| Cinghiale | 56,8 | 50,8 |
| Cavallo | 45,8 | 39,3 |
| Gigante | 62,1 | 75,3 |
| Aquila | 54,3 | 64,8 |
| Grifone | 33,8 | 28 |
| Angelo | 50 | 35,3 |
| Viverna | 50,4 | 38 |
| Arciere | 37,8 | 39,8 |
| Centauro | 54,8 | 42 |
| Fuciliere | 32,4 | 28,5 |

## Forme

| Forma | Vittorie |
|---|---:|
| Semplice | 46 |
| Bipartito | 50 |
| Quadripartito | 50 |

## Colori della figura

Ogni colore contro lo stesso scudo al naturale.

| Colore | Vittorie |
|---|---:|
| Rosso | 44,1 |
| Verde | 45,5 |
| Nero | 56,6 |
| Oro | 50,3 |
| Azzurro | 41,1 |
| Argento | 44,5 |
| Al naturale | 50 |

## Capi

Ogni capo contro squadre senza capo: 50 significa che il vantaggio vale il prezzo. Misure del 28 dicembre 2026, 600 partite per capo (1000 per Spinta e Luna).

| Capo | Vittorie |
|---|---:|
| Spada | 44,5 |
| Aquila | 42,5 |
| Ospedaliere | 45 |
| Cannone | 39,8 |
| Api | 40,3 |
| Arco | 42,7 |
| Giglio | 45,8 |
| Spinta | 44,5 |
| Luna | 34 |

## Magie

| Magia | Forza 2 | Forza 3 |
|---|---:|---:|
| Cupola d'Aurora | 40,8 | 37,5 |
| Rugiada Lunare | 45,8 | 34,3 |
| Rogo | 52,5 | 55 |
| Maremoto | 46 | 49,1 |
| Abisso | 48 | 42,3 |
| Bosco Vivo | 44,5 | 49 |

## Andamento delle partite

Dalla prova sulle creature (4400 partite):

| | |
|---|---:|
| Round in media | 5,7 |
| Attacchi a partita | 27,6 |
| Magie a partita | 5,1 |
| Finite abbattendo la torre | 32,2% |
| Finite eliminando le pedine | 66,3% |
| Finite allo scadere dei round | 1,5% |
| Vinte da chi muove per primo | 56,7% |

## Cosa resta fuori obiettivo

- **Gigante** ancora molto forte (62,1 in squadra, 75,3 in tre, 85 in tre col capo d'aquila; misure del 28 dicembre 2026, con 40 di salute e senza più eccezioni su colori e Abisso). Tre giganti contro uno scudo intero di un colore: 76 contro il Bosco Vivo, 80 contro l'Abisso, da 72 a 85 contro gli altri. Giocate dal computer, le due magie non bastano a fermarli. Va bene così: qualche combinazione più forte delle altre è voluta.
- **Grifone** (33,8), **Fuciliere** (32,4) e **Arciere** (37,8) deboli. Sullo scudo semplice l'Aquila sale a 64,8.
- **Capi**: la Luna è la più debole in media (34); Cannone (39,8) e Api (40,3) al limite.
- **Colori**: Nero sopra (56,6).
- **Magie difensive** a forza 3 basse (Cupola 37,5, Rugiada 34,3): in parte è l'IA che le usa male.
- La **torre** decide il 32,2% delle partite, appena sotto il terzo voluto; le partite a tempo scaduto sono l'1,5%, sopra l'1%.
