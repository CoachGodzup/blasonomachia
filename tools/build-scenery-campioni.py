#!/usr/bin/env python3
"""Estrae dall'Hexagon Pack di Kenney (CC0) gli oggetti delle mappe: cactus e cristallo.

Scrive un SVG per oggetto in assets/kenney/hexagon-pack/ e i data URL
in assets/kenney/scenery-campioni.json, letto da src/battle/scenery.ts. Stesso uso di tools/build-scenery.py:
    python3 tools/build-scenery-campioni.py cartella/Vector
"""
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('scenery', os.path.join(HERE, 'build-scenery.py'))
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)

# nome -> riquadro (x0, y0, x1, y1) nel foglio degli oggetti
OBJECTS = {
    'cactus': (1444, 267, 1470, 304),
    'cristallo': (346, 396, 369, 435),
}


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    sheet = base.Sheet(os.path.join(sys.argv[1], 'hexagonVector_objects.svg'))
    scenery = {}
    for name, area in OBJECTS.items():
        svg, w, h, _ = sheet.extract(name, area)
        path = os.path.join(base.OUT, name + '.svg')
        open(path, 'w', encoding='utf-8').write(svg)
        scenery[name] = {'w': w, 'h': h, 'src': base.data_url(path, 'image/svg+xml')}
    text = json.dumps(scenery, separators=(',', ':'), sort_keys=True)
    open(os.path.join(base.KENNEY, 'scenery-campioni.json'), 'w', encoding='utf-8').write(text)
    print(f'{len(scenery)} disegni, {len(text) // 1024} KB')


if __name__ == '__main__':
    main()
