#!/usr/bin/env python3
"""Fond peint + grille graduée en % (+ supports et cachettes du paint.json) pour mesurer les supports à l'œil.

  python3 tools/grid.py foret [l|p] [--nosup] [--zoom x0,x1,y0,y1] [--out /tmp/x.jpg]

Supports (paint.json, « sup ») : sol en vert, air en bleu clair, eau en bleu, flottaison en cyan, lignes en rouge
(épaisseur ∝ kmax), échelle « s » écrite à côté. Cachettes : rond jaune au point d'appui (bas de l'autocollant).
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COL = {'g': (40, 220, 40), 'air': (120, 200, 255), 'water': (30, 90, 255), 'float': (0, 230, 230), 'line': (255, 30, 30)}


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    key, o = a[0], (a[1] if len(a) > 1 else 'l')
    opt = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    im = Image.open(os.path.join(HERE, 'art', key, f'bg-{o}.webp')).convert('RGB')
    z = [float(v) for v in opt('--zoom', '0,100,0,100').split(',')]
    W, H = im.size
    im = im.crop((int(z[0] / 100 * W), int(z[2] / 100 * H), int(z[1] / 100 * W), int(z[3] / 100 * H)))
    tw = 1600 if o == 'l' else 1000
    im = im.resize((tw, int(im.size[1] * tw / im.size[0])))
    w, h = im.size
    X = lambda x: (x - z[0]) / (z[1] - z[0]) * w
    Y = lambda y: (y - z[2]) / (z[3] - z[2]) * h
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    try: font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 15)
    except Exception: font = None
    step = 5 if (z[1] - z[0]) <= 50 else 10
    for v in range(0, 101, step if step == 5 else 5):
        major = v % 10 == 0
        col = (255, 255, 255, 150 if major else 70)
        if z[0] <= v <= z[1]: d.line([(X(v), 0), (X(v), h)], fill=col, width=1)
        if z[2] <= v <= z[3]: d.line([(0, Y(v)), (w, Y(v))], fill=col, width=1)
        if major or step == 5:
            if z[0] <= v <= z[1]: d.text((X(v) + 2, 2), str(v), fill=(255, 255, 0, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
            if z[2] <= v <= z[3]: d.text((2, Y(v) + 1), str(v), fill=(255, 255, 0, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    pj = os.path.join(HERE, 'art', key, 'paint.json')
    if '--nosup' not in sys.argv and os.path.exists(pj):
        P = json.load(open(pj))[o]
        for s in P.get('sup', []):
            c = COL.get(s.get('t', 'g'), (255, 0, 255))
            lab = f"{','.join(s.get('z', []))} s={s.get('s')}" + (f" k≤{s['kmax']}" if 'kmax' in s else '')
            if s.get('t') == 'line':
                pts = [(X(p[0]), Y(p[1])) for p in s['l']]
                d.line(pts, fill=c + (255,), width=int(3 + 6 * min(1.5, s.get('kmax', .6))))
                d.text((pts[0][0], pts[0][1] - 18), lab, fill=c + (255,), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
            else:
                poly = s['p'] if 'p' in s else [[s['r'][0], s['r'][2]], [s['r'][1], s['r'][2]], [s['r'][1], s['r'][3]], [s['r'][0], s['r'][3]]]
                pts = [(X(p[0]), Y(p[1])) for p in poly]
                d.polygon(pts, fill=c + (55,), outline=c + (255,))
                for q in s.get('no', []):
                    qp = q if isinstance(q[0], list) else [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]]
                    d.polygon([(X(a[0]), Y(a[1])) for a in qp], fill=(0, 0, 0, 90), outline=(255, 0, 0, 255))
                cx = sum(p[0] for p in pts) / len(pts); cy = min(p[1] for p in pts)
                d.text((cx - 40, cy + 2), lab, fill=(255, 255, 255, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
        for hd in P.get('hides', []):
            x, y = X(hd[0]), Y(hd[1])
            d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(255, 220, 0, 255), outline=(0, 0, 0, 255))
            d.text((x + 9, y - 8), hd[2], fill=(255, 220, 0, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    out = opt('--out', f'/tmp/claude/cherche/grid-{key}-{o}.jpg')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB').save(out, quality=85)
    print(out)


if __name__ == '__main__':
    main()
