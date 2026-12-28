#!/usr/bin/env python3
"""Estrae le insegne dei capi dagli stemmi di Wikimedia Commons e le scrive in assets/insegne/ (fonti e licenze in CREDITS.md).

Uso: python3 tools/build-insegne.py cartella     (con dentro genova.svg, giglio.svg, cannone.svg, vado.svg, arco.svg, veterinaria.svg)
Serve Inkscape. L'ape, piatta nell'originale, riceve contorno scuro e tre toni come le figure di Sodacan, con gli ori del giglio.
L'arco del capo viene dallo stemma d'esempio 26-50 e prende contorno e due toni d'oro.
La testa d'ariete, già in stile Sodacan, diventa dorata con corna e occhi al naturale. La luna è disegnata qui.
"""
import os
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'insegne')
NS = '{http://www.w3.org/2000/svg}'
BASE, SHADE, LIGHT, LINE = '#ffe24b', '#ddad00', '#fff2ac', '#554400'
SOLID = ['path3977', 'path3985', 'path3999', 'path4011', 'path4013', 'path4027']     # ali, testa, torace, addome


def inkscape(*args):
    return subprocess.run(['inkscape', *args], check=True, capture_output=True, text=True).stdout


def shade_bee(src, dst):
    ET.register_namespace('', NS[1:-1])
    tree = ET.parse(src)
    parent = {c: p for p in tree.iter() for c in p}
    bee = next(e for e in tree.iter() if e.get('id') == 'g3975')
    k, ox, oy = 0.46708589, 65.418303, 42.7402                       # trasformazione del gruppo nel foglio
    boxes = {r[0]: [float(v) for v in r[1:]] for r in (line.split(',') for line in inkscape('--query-all', src).splitlines()) if len(r) == 5}
    for e in list(bee.iter()):
        if e.tag != NS + 'path':
            if e.get('style'):
                del e.attrib['style']
            continue
        name, d = e.get('id'), e.get('d')
        e.attrib.pop('style', None)
        e.attrib.update(fill=BASE if 'z' in d.lower() else 'none', stroke=LINE, **{'stroke-width': '5.5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round'})
        if name not in SOLID:
            continue
        x, y, w, h = boxes[name]
        cx, cy = (x + w / 2 - ox) / k, (y + h / 2 - oy) / k
        group = ET.Element(NS + 'g')
        clip = ET.SubElement(group, NS + 'clipPath', id='c-' + name)
        ET.SubElement(clip, NS + 'path', d=d)
        inner = ET.SubElement(group, NS + 'g', {'clip-path': f'url(#c-{name})'})
        ET.SubElement(inner, NS + 'path', d=d, fill=SHADE)
        ET.SubElement(inner, NS + 'path', d=d, fill=BASE, transform='translate(-9 -7)')
        ET.SubElement(inner, NS + 'path', d=d, fill=LIGHT, transform=f'translate({cx - 7} {cy - 7}) scale(.5) translate({-cx} {-cy})')
        p = parent[e]
        i = list(p).index(e)
        p.remove(e)
        e.set('fill', 'none')
        group.append(e)
        p.insert(i, group)
    tree.write(dst)


def shade_arco(src, dst):
    ET.register_namespace('', NS[1:-1])
    tree = ET.parse(src)
    arc = next(e for e in tree.iter() if e.get('id') == 'g22038')
    for e in arc.iter():
        style = e.get('style')
        if not style:
            continue
        for old, new in (('#0e2a51', LINE), ('#0b52b5', BASE), ('#0e68e3', LIGHT)):
            style = style.replace(old, new)
        e.set('style', style)
    tree.write(dst)


HORN = {'#2D2D2D': '#a8793f', '#212121': '#6f4a20', '#4D4D4D': '#d0a566', '#262626': '#5a3a17', '#0D0D0D': '#a8793f', '#F6E078': '#a8793f', '#CDAC00': '#311807', '#000000': '#311807'}
FLEECE = {'#404040': BASE, '#595959': LIGHT, '#262626': SHADE, '#7F7F7F': SHADE, '#000000': LINE}
RAM, HORNS = range(168, 301), [*range(168, 216), *range(222, 249), *range(279, 294), *range(295, 301)]    # pezzi dello stemma, in ordine


def golden_ram(src, dst):
    ET.register_namespace('', NS[1:-1])
    tree = ET.parse(src)
    sheet = tree.getroot()[0]
    for i, e in enumerate(list(sheet)):
        if i not in RAM:
            sheet.remove(e)
            continue
        tones = HORN if i in HORNS else FLEECE
        for key in ('fill', 'stroke'):
            if e.get(key) in tones:
                e.set(key, tones[e.get(key)])
        if e.get('fill') is None:
            e.set('fill', FLEECE['#000000'])
    tree.write(dst)


def moon(dst):
    light, base, shade, line = '#ffffff', '#e4e7ec', '#aab1be', '#4a5162'
    disc = '<circle cx="50" cy="50" r="42" '
    craters = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{shade}"/><circle cx="{x + r * .22:.1f}" cy="{y + r * .22:.1f}" r="{r * .72:.1f}" fill="#c9cfd9"/>'
                      for x, y, r in ((61, 34, 9), (36, 53, 7), (58, 66, 11), (33, 32, 4.5), (77, 53, 4.5), (40, 74, 4)))
    with open(dst, 'w', encoding='utf-8') as out:
        out.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="c">{disc}/></clipPath><g clip-path="url(#c)">{disc}fill="{shade}"/>'
                  f'{disc}fill="{base}" transform="translate(-8 -8)"/>{disc}fill="{light}" transform="translate(-22 -22)"/>{craters}</g>'
                  f'{disc}fill="none" stroke="{line}" stroke-width="5"/></svg>')


def keep_only(src, dst, ids):
    tree = ET.parse(src)
    root = tree.getroot()
    for e in list(root):
        if e.tag != NS + 'defs' and e.get('id') not in ids:
            root.remove(e)
    tree.write(dst)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    src = os.path.abspath(sys.argv[1])
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        bee = os.path.join(tmp, 'api.svg')
        shade_bee(os.path.join(src, 'genova.svg'), bee)
        arc = os.path.join(tmp, 'arco.svg')
        shade_arco(os.path.join(src, 'arco.svg'), arc)
        ram = os.path.join(tmp, 'ariete.svg')
        golden_ram(os.path.join(src, 'veterinaria.svg'), ram)
        disc = os.path.join(tmp, 'luna.svg')
        moon(disc)
        for path, name in ((ram, 'ariete'), (disc, 'luna')):
            inkscape(path, '--export-area-drawing', '-w', '256', '-o', os.path.join(OUT, name + '.png'))
        swords = os.path.join(tmp, 'spada.svg')
        keep_only(os.path.join(src, 'vado.svg'), swords, ['g22440', 'g22466'])
        inkscape(swords, '--export-area-drawing', '-w', '256', '-o', os.path.join(OUT, 'spada.png'))
        for path, node, name, *more in [(bee, 'g3975', 'api'), ('giglio.svg', 'g5388-2', 'giglio'),
                                        ('cannone.svg', 'g77644', 'cannone', '--export-area=151:308:293:376')]:
            inkscape(os.path.join(src, path), '--export-id=' + node, '--export-id-only', '-w', '256', *more, '-o', os.path.join(OUT, name + '.png'))
    inkscape(arc, '--export-id=g588', '--export-id-only', '-w', '256', '-o', os.path.join(OUT, 'arco.png'))
    print(', '.join(sorted(os.listdir(OUT))))


if __name__ == '__main__':
    main()
