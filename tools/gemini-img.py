#!/usr/bin/env python3
"""Génère une image avec Gemini (API AI Studio) — dessins des tableaux « peints ».

Usage : python3 tools/gemini-img.py OUT.png --ratio 16:9 [--size 2K] [--ref IMG ...] [--model M] < prompt.txt
La clé est lue dans ~/.openclaw/secrets/google-ai-api.txt (jamais dans le dépôt).
"""
import argparse, base64, json, os, sys, urllib.request

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('--ratio', default='16:9'); ap.add_argument('--size', default='2K')
ap.add_argument('--ref', action='append', default=[]); ap.add_argument('--model', default='gemini-3-pro-image')
a = ap.parse_args()
key = open(os.path.expanduser('~/.openclaw/secrets/google-ai-api.txt')).read().strip()
parts = [{'text': sys.stdin.read()}]
for r in a.ref:
    mime = 'image/png' if r.endswith('.png') else 'image/webp' if r.endswith('.webp') else 'image/jpeg'
    parts.append({'inline_data': {'mime_type': mime, 'data': base64.b64encode(open(r, 'rb').read()).decode()}})
body = {'contents': [{'parts': parts}],
        'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': a.ratio, 'imageSize': a.size}}}
req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent',
                             data=json.dumps(body).encode(), headers={'x-goog-api-key': key, 'Content-Type': 'application/json'})
try:
    d = json.load(urllib.request.urlopen(req, timeout=300))
except urllib.error.HTTPError as e:
    sys.exit(f'HTTP {e.code}: {e.read().decode()[:500]}')
for c in d.get('candidates', []):
    for p in c.get('content', {}).get('parts', []):
        if 'inlineData' in p:
            open(a.out, 'wb').write(base64.b64decode(p['inlineData']['data']))
            print('OK', a.out); sys.exit(0)
sys.exit('pas d\'image : ' + json.dumps(d)[:600])
