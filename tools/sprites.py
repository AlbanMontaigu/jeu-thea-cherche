#!/usr/bin/env python3
"""Bibliothèque d'autocollants peints commune à tous les tableaux (art/spr/<nom>.webp).

  python3 tools/sprites.py gen [--only nom1,nom2]   planches Gemini 4×4 des autocollants absents (ou --only), détourage
  python3 tools/sprites.py js                       écrit sprites.js (SPR, SPRK, SPRFRONT) depuis tools/sprites.tsv
  python3 tools/sprites.py contact                  planche de contrôle étiquetée (/tmp/claude/cherche/contact-*.jpg)

Catalogue : tools/sprites.tsv. Génération HORS sandbox (le proxy tronque la réponse de Gemini).
"""
import os, sys, subprocess, json
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPR = os.path.join(HERE, 'art', 'spr')
SRC = os.path.join(HERE, 'art-src', 'spr')
# trous fermés à vider (anses, roues, beignet…) — jamais un sujet blanc plein (œuf, cygne, mouton)
HOLES = 'basket,bucket,h-basket,cart,ladder,scissors,teapot,coffee,tea,bicycle,pretzel,donut,bagel,paperclip,key,bowarrow,trumpet,scooter,cup,milk'
STYLE = ('Style: warm hand-painted children picture-book illustration (gouache / soft digital painting), clean soft '
         'dark-brown outline, bright harmonious colors, soft shading, cute and friendly, exactly matching a toddler '
         '"look and find" book. Each subject is painted directly on the background exactly like a picture-book cut-out '
         'element: NO white sticker border, NO die-cut outline, NO halo — only a continuous dark-brown outline closely '
         'hugging the subject. Each subject is isolated, complete, seen from the side or three-quarter (animals and '
         'vehicles facing right), NOT touching any other subject, with generous empty space between them. Background: '
         'perfectly plain flat pure white (#FFFFFF), no ground, no shadow on the ground, no frame, no grid lines, no '
         'text, no labels, no numbers, no letters anywhere (not even on books, signs or tickets). Arrange them in a '
         'regular grid of 4 columns and 4 rows, in this exact order, left to right, top to bottom: ')


def rows():
    out = []
    for l in open(os.path.join(HERE, 'tools', 'sprites.tsv'), encoding='utf8').read().splitlines():
        if l and not l.startswith('#'):
            e, n, k, d = l.split('\t')
            out.append((e, n, float(k), d))
    return out


def gen(only=None):
    os.makedirs(SPR, exist_ok=True); os.makedirs(SRC, exist_ok=True)
    todo = [r for r in rows() if (only and r[1] in only) or (not only and not os.path.exists(os.path.join(SPR, r[1] + '.webp')))]
    sheets = [todo[i:i + 16] for i in range(0, len(todo), 16)]
    tag = 'o' if only else 's'
    base = len([f for f in os.listdir(SRC) if f.endswith('.txt')])

    def one(j, sh):
        name = os.path.join(SRC, f'{tag}{base + j:02d}')
        open(name + '.txt', 'w').write(STYLE + ', '.join(r[3] for r in sh) + '.')
        for attempt in range(3):
            p = subprocess.run([sys.executable, os.path.join(HERE, 'tools', 'gemini-img.py'), name + '.png', '--ratio', '1:1'],
                               stdin=open(name + '.txt'), capture_output=True, text=True)
            if p.returncode == 0: break
        else:
            return f'ÉCHEC {name}: {p.stderr[-300:]}'
        c = subprocess.run([sys.executable, os.path.join(HERE, 'tools', 'cutout.py'), name + '.png', '4', '4', SPR,
                            *[r[1] for r in sh], '--holes', HOLES], capture_output=True, text=True)
        return f'{os.path.basename(name)}: ' + ' '.join(l.split()[0] + '?' for l in c.stdout.splitlines() if l.startswith('VIDE')) + (c.stderr[-200:] if c.returncode else 'ok')

    with ThreadPoolExecutor(3) as ex:   # quota partagé (20/min) avec les autres générations
        for r in ex.map(lambda a: one(*a), enumerate(sheets)):
            print(r, flush=True)


def js():
    R = rows()
    spr = {e: n for e, n, k, d in R if e != '-'}
    sk = {e: k for e, n, k, d in R if e != '-'}
    front = {'bush': 'bush', 'hay': 'haybale', 'rock': 'h-boulder', 'towel': 'h-towel', 'leaves': 'h-leaves',
             'reeds': 'h-reeds', 'basket': 'h-basket', 'gift': 'h-gift', 'floe': 'h-floe', 'crate': 'h-crate',
             'dune': 'h-dune', 'suitcase': 'h-suitcase', 'cushion': 'h-cushion', 'crater': 'h-crater', 'stool': 'h-stool'}
    paint = {}
    art = os.path.join(HERE, 'art')
    for d in sorted(os.listdir(art)):
        p = os.path.join(art, d, 'paint.json')
        if os.path.exists(p): paint[d] = json.load(open(p))
    s = ('/* GÉNÉRÉ par tools/sprites.py js — ne pas éditer. Source : tools/sprites.tsv, art/<tableau>/paint.json.\n'
         '   SPR : emoji → autocollant (art/spr/<nom>.webp) ; SPRK : taille relative réelle (le moteur ramène chaque\n'
         '   tableau à son plus grand objet) ; SPRFRONT : forme de cachette → autocollant ; PAINT : tableaux peints\n'
         '   (zones et cachettes en % de l\'image, par orientation). */\n'
         f'const SPR = {json.dumps(spr, ensure_ascii=False)};\n'
         f'const SPRK = {json.dumps(sk, ensure_ascii=False)};\n'
         f'const SPRFRONT = {json.dumps(front)};\n'
         f'const PAINT = {json.dumps(paint, ensure_ascii=False)};\n')
    open(os.path.join(HERE, 'sprites.js'), 'w', encoding='utf8').write(s)
    print('sprites.js :', len(spr), 'autocollants,', len(paint), 'tableaux peints,', len(s) // 1024, 'Ko')


def contact():
    from PIL import Image, ImageDraw
    R = rows(); cell = 150
    for part in range(0, len(R), 96):
        ch = R[part:part + 96]
        sheet = Image.new('RGB', (12 * cell, ((len(ch) + 11) // 12) * (cell + 16)), (70, 140, 60))
        dr = ImageDraw.Draw(sheet)
        for i, (e, n, k, d) in enumerate(ch):
            x, y = (i % 12) * cell, (i // 12) * (cell + 16)
            p = os.path.join(SPR, n + '.webp')
            if os.path.exists(p):
                im = Image.open(p); im.thumbnail((cell - 10, cell - 10)); sheet.paste(im, (x + 5, y + 5), im)
            else: dr.rectangle((x + 5, y + 5, x + cell - 5, y + cell - 5), outline=(255, 0, 0), width=3)
            dr.text((x + 4, y + cell), n, fill=(255, 255, 255))
        out = f'/tmp/claude/cherche/contact-{part // 96}.jpg'; sheet.save(out, quality=85); print(out)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'gen': gen(set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None)
    elif cmd == 'js': js()
    elif cmd == 'contact': contact()
