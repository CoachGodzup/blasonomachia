# Blasonomachia — Balance

Measured on 23 December 2026, unless stated otherwise. The rules are in [`DESIGN.md`](DESIGN.md) and in [`src/core/`](src/core).

## Method

`node tools/balance.mjs 400` makes the AI play against itself, at full strength, with the real rules. Every match is played twice with the sides swapped, 400 games per entry. **50 = even**: the goal is between 45 and 55, and between 40 and 60 is accepted. Differences of 2-3 points are noise.

This holds for the AI, not for people: the AI makes little use of defences, so the values have to be confirmed by playing.

## Creatures

Measured on 2 January 2027, with the new scale of health and the Bombard, 300 games per entry. "In a squad" is the creature on half of a shield parted in two; "all alike" is the creature on the plain shield.

| Creature | In a squad | All alike |
|---|---:|---:|
| Lion | 52.3 | 49.7 |
| Boar | 56.3 | 55.3 |
| Horse | 54.7 | 56.3 |
| Giant | 56.7 | 57 |
| Eagle | 34.3 | 18.3 |
| Griffin | 46.7 | 50.7 |
| Angel | 51 | 42.7 |
| Wyvern | 45.3 | 29.2 |
| Archer | 52 | 48.7 |
| Centaur | 51.3 | 54 |
| Fusilier | 41 | 18.3 |
| Bombard | 54.7 | 49 |

Forms, chiefs and spells below were measured **before** the new scale and have to be measured again.

## Forms

| Form | Wins |
|---|---:|
| Plain (*semplice*) | 46 |
| Parted in two (*bipartito*) | 50 |
| Quartered (*quadripartito*) | 50 |

## Colours of the figure

Each colour against the same shield in natural colours. "Fixed" is the fixed bonus and penalty of 0.10.0; "once a game" the sparks of 0.10.1, both measured in December 2026 with 400 games. "Recharged" are the sparks that come back next to the tower, with the new creatures: 900 games per colour, 300 for each form, 2 January 2027. Without the recharge the same creatures give 1 or 2 points less.

| Colour | Fixed | Once a game | Recharged |
|---|---:|---:|---:|
| Gules | 61.9 | 46.5 | 43.6 |
| Vert | 67.8 | 52.4 | 47.7 |
| Sable | 82 | 49.5 | 44.2 |
| Or | 76.4 | 58.3 | 61.8 |
| Azure | 61.8 | 53.3 | 49.8 |
| Argent | 67.3 | 47.3 | 46.1 |
| Natural | 50 | 50 | 50 |

The price moves everything: at 20% of the health the colours were all between 66 and 69, measured before spells were separated from the units.

## Chiefs

Each chief against squads without a chief: 50 means that the bonus is worth its price. Measured on 28 December 2026, 600 games per chief (1000 for Push and Moon).

| Chief | Wins |
|---|---:|
| Sword | 44.5 |
| Eagle | 42.5 |
| Hospitaller | 45 |
| Cannon | 39.8 |
| Bees | 40.3 |
| Bow | 42.7 |
| Lily | 45.8 |
| Push | 44.5 |
| Moon | 34 |

## Spells

Measured on 31 December 2026, 300 games each, with spells that no longer take the place of an attack.

| Spell | Strength 2 | Strength 3 |
|---|---:|---:|
| Aurora Dome (*Cupola d'Aurora*) | 36 | 25.3 |
| Lunar Dew (*Rugiada Lunare*) | 45 | 33.3 |
| Pyre (*Rogo*) | 48 | 47 |
| Tidal Wave (*Maremoto*) | 56.7 | 51.3 |
| Abyss (*Abisso*) | 48 | 41 |
| Living Wood (*Bosco Vivo*) | 54.7 | 47.3 |

## How games go

From the run on the creatures (3600 games, 2 January 2027):

| | |
|---|---:|
| Average rounds | 4.9 |
| Attacks per game | 17.9 |
| Spells per game | 8.6 |
| Ended by bringing down the tower | 23.9% |
| Ended by eliminating the units | 74.9% |
| Ended when the rounds ran out | 1.2% |
| Won by whoever moves first | 63.9% |

## What is still off target

- **Eagle** (34.3, 18.3 all alike): it is meant to be the most fragile, and the computer plays hit and run badly. Eight eagles sent straight at the tower bring it down within round 2 in about one game out of ten (200 games with a prototype), so the dive does not decide games by itself.
- **All alike**: Fusilier (18.3), Wyvern (29.2) and Angel (42.7) need other creatures around them. It is the price of a support job.
- **Or** (61.8) is a little too strong, **Gules** (43.6) and **Sable** (44.2) a little weak. The computer does not go back to the tower on purpose to recharge: a person will get more out of it.
- **Whoever moves first** wins 63.9%: too much.
- **Chiefs**: the Moon is the weakest on average (34); Cannon (39.8) and Bees (40.3) are borderline.
- **Colours, creature by creature** (60 games each, so only a hint, measured before spells were separated from the units): the Eagle gains from every colour (60 to 83) and the Archer from Or (85); the Lion (17 to 45) and the Griffin (23 to 50) lose with almost all of them. Blows go in tens, so a quarter of the health is worth a whole blow to some and nothing to others.
- **Towers**: with 120 health, those that decide the game go from 30.2% to 11.8% with the sparks and the spells separated from the units (1200 games between random shields). Lowering the health brings them back: 16.4% at 100, **20.9% at 90, the value in use** (2000 games), 24.4% at 80, 38.5% at 60 (1000 games each). The goal is a third. Whoever moves first wins 58.2%.
- **Defensive spells** at strength 3 are low (Dome 25.3, Dew 33.3): in part because the AI uses them badly.
- The **tower** decides 23.9% of the games, under the third we want.
