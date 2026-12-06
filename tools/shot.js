// Captures pour regarder les tableaux : node tools/shot.js [DOSSIER] [taille:tableau[:palier] …]
//   tableau = n° (0–35) ou clé (ferme, plage…) ; palier 0–3 (défaut 2 : beaucoup d'objets et de fouillis).
//   Hasard figé (Math.random à graine) : deux captures du même tableau se comparent (avant / après).
//   Par défaut : chaque tableau en paysage 1280x800 et portrait 800x1280. Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const OUT = process.argv[2] || '/tmp/cherche-shots';
const KEYS = [...fs.readFileSync(path.join(ROOT, 'scenes.js'), 'utf8').matchAll(/\{key:'([\w-]+)'/g)].map(m => m[1]);
const WANT = process.argv.slice(3).length ? process.argv.slice(3) : KEYS.flatMap(k => ['1280x800:' + k, '800x1280:' + k]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/json' };
const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  let errors = 0;
  for (const w of WANT) {
    const [size, s, t = '2'] = w.split(':'), [W, H] = size.split('x').map(Number);
    const n = /^\d+$/.test(s) ? +s : KEYS.indexOf(s);
    if (n < 0) { errors++; console.log('ERREUR tableau inconnu : ' + s); continue; }
    const pg = await b.newPage({ viewport: { width: W, height: H } });
    pg.on('pageerror', e => { errors++; console.log('ERREUR ' + w + ' : ' + e.message); });
    await pg.addInitScript(() => { let a = 12345; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
    await pg.goto(url + `#s=${n}&f=0&t=${t}&r=1`);
    await pg.waitForFunction(() => { const i = document.querySelector('#bgimg'); return i && i.complete && i.naturalWidth > 0 && [...document.querySelectorAll('.item img')].every(x => x.complete); });
    await pg.waitForTimeout(1200);
    const f = path.join(OUT, `${size}-${KEYS[n]}.png`);
    await pg.screenshot({ path: f });
    console.log(f);
    await pg.close();
  }
  await b.close(); srv.close();
  console.log('VERDICT: ' + (errors ? 'FAIL' : 'OK'));
});
