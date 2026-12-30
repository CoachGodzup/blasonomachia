#!/usr/bin/env python3
"""Il torse (cercine) sotto il cimiero, uno per tinta: assets/victory/torse-*.svg.

L'originale di Sodacan, argento e rosso, è torse-rosso.svg. Le altre tinte prendono la tavolozza Sodacan;
torse-pari.svg, per il pareggio, ha il rosso e l'azzurro delle due squadre.
"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent / 'assets' / 'victory'
# dal chiaro allo scuro: due luci, corpo, ombra, ombra fonda, bordo
RED = ['#e9001a', '#de001a', '#cc0000', '#ba0000', '#aa0000', '#800000']
WHITE = {'#ffffff': 0, '#f8f8f8': 1, '#f4f4f4': 2, '#e6e6e6': 3, '#d8d8d8': 3, '#b3b3b3': 4, '#666666': 5}
BLUE = ['#4286ec', '#2c77e7', '#1668e2', '#1353b4', '#162e52', '#162e52']
TINTS = {
    'azzurro': BLUE,
    'oro': ['#fff1a1', '#feea87', '#fee46e', '#e4c900', '#806600', '#806600'],
    'nero': ['#4d4d4d', '#3d3d3d', '#2d2d2d', '#212121', '#000000', '#000000'],
    'verde': ['#21cb6d', '#21bc65', '#21ad5e', '#218b4d', '#2a4a16', '#2a4a16'],
}


def paint(svg, shades):
    return re.sub('#[0-9a-f]{6}', lambda m: shades.get(m[0], m[0]), svg)


source = (HERE / 'torse-rosso.svg').read_text()
for name, tint in TINTS.items():
    (HERE / f'torse-{name}.svg').write_text(paint(source, dict(zip(RED, tint))))
(HERE / 'torse-pari.svg').write_text(paint(source, {**dict(zip(RED, BLUE)), **{w: RED[i] for w, i in WHITE.items()}}))
