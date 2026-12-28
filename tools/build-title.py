#!/usr/bin/env python3
"""Disegna la scritta "Blasonomachia" della pagina d'ingresso: assets/menu/titolo.svg.

Le lettere diventano tracciati, così la pagina non carica nessun carattere: sono disposte ad arco
e sodacanizzate (vedi .opencode/agents/sodacan.md): palette Or, capolettera rosso Gules dei manoscritti,
toni piatti dai bordi netti, contorno scuro della stessa tinta, luce da in alto a sinistra.

Carattere: UnifrakturMaguntia di j. 'mach' wust (SIL Open Font License 1.1),
https://github.com/google/fonts/tree/main/ofl/unifrakturmaguntia

Uso: python3 tools/build-title.py UnifrakturMaguntia-Book.ttf   (serve fontTools: pip install fonttools)
"""
import math
import os
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

WORD = 'Blasonomachia'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'menu', 'titolo.svg')

font = TTFont(sys.argv[1])
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
upm = font['head'].unitsPerEm
names = [cmap[ord(c)] for c in WORD]
total = sum(glyphs[n].width for n in names)
radius = total * 1.9  # arco appena accennato

placed, box, x = [], [], 0
for name in names:
    glyph = glyphs[name]
    pen, bounds = SVGPathPen(glyphs), BoundsPen(glyphs)
    glyph.draw(pen)
    glyph.draw(bounds)
    half = glyph.width / 2
    angle = (x + half - total / 2) / radius
    dx, dy = radius * math.sin(angle), radius * (1 - math.cos(angle))
    placed.append((f'translate({dx:.0f} {dy:.0f}) rotate({math.degrees(angle):.2f}) translate({-half:.0f} 0)',
                   pen.getCommands()))
    x0, y0, x1, y1 = bounds.bounds
    for px, py in ((x0, -y0), (x1, -y0), (x0, -y1), (x1, -y1)):
        px -= half
        box.append((dx + px * math.cos(angle) - py * math.sin(angle), dy + px * math.sin(angle) + py * math.cos(angle)))
    x += glyph.width

s = upm / 1000  # spessori pensati su un quadrato di 1000 unità
pad = 45 * s
left, right = min(p[0] for p in box) - pad, max(p[0] for p in box) + pad
top, bottom = min(p[1] for p in box) - pad, max(p[1] for p in box) + pad
# Palette Sodacan: ombra (il contorno al 40% sopra lo scuro), scuro, medio, chiaro, contorno
OR = ('#806600', '#e4c900', '#fee46e', '#fff1a1', '#806600')
GULES = ('#920000', '#cd0707', '#e94545', '#ee6c6c', '#920000')


def shift(ref, d, **attrs):
    """La sagoma spostata di d unità: verso la luce se d è negativo."""
    extra = ''.join(f' {k.replace("_", "-")}="{v}"' for k, v in attrs.items())
    return f'<use href="#{ref}" x="{d * s:.0f}" y="{d * s:.0f}"{extra}/>'


defs, outlines, bodies = [], [], []
for i, (place, d) in enumerate(placed):
    g = f'g{i}'
    deep, dark, mid, light, line = GULES if i == 0 else OR
    defs.append(f'<path id="{g}" transform="scale(1 -1)" d="{d}"/>'
                f'<clipPath id="c{i}"><use href="#{g}"/></clipPath>'
                # quello che resta della sagoma tolta la sua copia spostata: un filo sul bordo scelto
                f'<mask id="lit{i}">{shift(g, 0, fill="#fff")}{shift(g, 13, fill="#000")}</mask>'
                f'<mask id="dim{i}">{shift(g, 0, fill="#fff")}{shift(g, -13, fill="#000")}</mask>')
    outlines.append(f'<g transform="{place}">'
                    + shift(g, 0, fill=line, stroke=line, stroke_width=f'{46 * s:.0f}') + '</g>')
    bodies.append(f'<g transform="{place}"><g clip-path="url(#c{i})">'
                  + shift(g, 0, fill=dark) + shift(g, -24, fill=mid) + shift(g, -66, fill=light)
                  + shift(g, 0, fill=deep, opacity='.4', mask=f'url(#dim{i})')
                  + shift(g, 0, fill='#fefefe', opacity='.6', mask=f'url(#lit{i})')
                  + '</g></g>')
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left:.0f} {top:.0f} {right - left:.0f} {bottom - top:.0f}" '
       f'width="{(right - left) / 4:.0f}" height="{(bottom - top) / 4:.0f}" stroke-linejoin="round">'
       f'<defs>{"".join(defs)}</defs>{"".join(outlines)}{"".join(bodies)}</svg>\n')
with open(OUT, 'w') as out:
    out.write(svg)
print(OUT, len(svg), 'byte')
