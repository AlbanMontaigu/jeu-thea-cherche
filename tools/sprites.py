#!/usr/bin/env python3
"""Bibliothèque d'autocollants peints commune à tous les tableaux (art/spr/<nom>.webp).

  python3 tools/sprites.py gen [--only nom1,nom2]   planches Gemini 4×4 des autocollants absents (ou --only), détourage
  python3 tools/sprites.py js                       écrit sprites.js (SPR, SPRK, SPRFRONT, SPRPOSE) depuis tools/sprites.tsv
                                                    et art/paint.js (SPRB, PAINT : boîtes, supports) + son ?v= dans index.html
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
            f = l.split('\t')
            out.append((f[0], f[1], float(f[2]), f[3]))
    return out


def poses():
    """5e colonne facultative : fly (peut être en l'air), hang (pend sous une branche), swim, float (ligne de flottaison)."""
    out = {}
    for l in open(os.path.join(HERE, 'tools', 'sprites.tsv'), encoding='utf8').read().splitlines():
        f = l.split('\t')
        if l and not l.startswith('#') and len(f) > 4 and f[4]: out[f[1]] = f[4]
    return out


def boxes(names):
    """Boîte opaque de chaque autocollant : [w/h, gauche, haut, droite, bas] en fraction de l'image. Le bas est la
    dernière ligne vraiment opaque (≥ 2 % de la largeur) : une queue ou une ficelle ne fait pas flotter l'objet."""
    from PIL import Image
    out = {}
    for n in sorted(set(names)):
        f = os.path.join(SPR, n + '.webp')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGBA'); w, h = im.size
        a = im.getchannel('A').point(lambda v: 255 if v > 60 else 0)
        l, t, r, b = a.getbbox()
        px = a.load(); need = max(3, w * .02)
        while b - 1 > t and sum(1 for x in range(l, r) if px[x, b - 1]) < need: b -= 1
        out[n] = [round(w / h, 3), round(l / w, 3), round(t / h, 3), round(r / w, 3), round(b / h, 3)]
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
            p = subprocess.run([sys.executable, os.path.join(HERE, 'tools', 'gpt-img.py'), name + '.png', '--ratio', '1:1'],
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
    box = boxes([n for e, n, k, d in R] + list(front.values()))
    pose = poses()
    paint = {}
    art = os.path.join(HERE, 'art')
    for d in sorted(os.listdir(art)):
        p = os.path.join(art, d, 'paint.json')
        if os.path.exists(p): paint[d] = json.load(open(p))
    s = ('/* GÉNÉRÉ par tools/sprites.py js — ne pas éditer. Source : tools/sprites.tsv.\n'
         '   SPR : emoji → autocollant (art/spr/<nom>.webp) ; SPRK : taille relative (adulte ≈ 1, comprimée pour rester\n'
         '   lisible : ours > biche > renard > hérisson > coccinelle) ; SPRFRONT : forme de cachette → autocollant ;\n'
         '   SPRPOSE : fly (peut être en l\'air), hang (pend sous une branche), swim, float (ligne de flottaison).\n'
         '   Boîtes des autocollants et tableaux peints : art/paint.js (servi avec les images, hors Dockerfile). */\n'
         f'const SPR = {json.dumps(spr, ensure_ascii=False)};\n'
         f'const SPRK = {json.dumps(sk, ensure_ascii=False)};\n'
         f'const SPRFRONT = {json.dumps(front)};\n'
         f'const SPRPOSE = {json.dumps(pose, separators=(",", ":"))};\n')
    open(os.path.join(HERE, 'sprites.js'), 'w', encoding='utf8').write(s)
    # données des images (boîtes opaques, supports des tableaux) : dans art/, servies avec les images depuis GitHub
    # (le Dockerfile embarqué n'a pas la place), appelées par index.html avec ?v=<empreinte> (cache « immutable »)
    a = ('/* GÉNÉRÉ par tools/sprites.py js — ne pas éditer. Source : art/spr/*.webp, art/<tableau>/paint.json.\n'
         '   SPRB : boîte opaque [w/h, gauche, haut, droite, bas] (fractions de l\'image) → ancrage par le bas réel ;\n'
         '   PAINT : tableaux peints (supports « sup » et cachettes, en % de l\'image, par orientation). */\n'
         f'const SPRB = {json.dumps(box, separators=(",", ":"))};\n'
         f'const PAINT = {json.dumps(paint, ensure_ascii=False, separators=(",", ":"))};\n')
    open(os.path.join(art, 'paint.js'), 'w', encoding='utf8').write(a)
    import hashlib, re
    v = hashlib.sha1(a.encode()).hexdigest()[:10]
    ip = os.path.join(HERE, 'index.html'); html = open(ip, encoding='utf8').read()
    tag = f'<script src="art/paint.js?v={v}"></script>'
    html = re.sub(r'<script src="art/paint\.js[^"]*"></script>', tag, html) if 'art/paint.js' in html else \
        html.replace('<script src="sprites.js"></script>', '<script src="sprites.js"></script>\n' + tag)
    open(ip, 'w', encoding='utf8').write(html)
    print('sprites.js :', len(spr), 'autocollants,', len(s) // 1024, 'Ko ; art/paint.js :', len(paint), 'tableaux peints,', len(a) // 1024, 'Ko')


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
