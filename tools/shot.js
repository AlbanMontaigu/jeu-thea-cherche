// Captures pour regarder les tableaux : node tools/shot.js [DOSSIER] [--sup] [--seed N] [--jpg] [taille:tableau[:palier] …]
//   --sup : superpose les supports (sol vert, lignes rouges, air bleu clair, eau bleue, surface cyan) et le point
//   d'appui de chaque objet (rond jaune ; rose = détail). --seed : autre tirage. --jpg : JPEG ≤ 1100 px de large.
//   tableau = n° (0–35) ou clé (ferme, plage…) ; palier 0–3 (défaut 2 : beaucoup d'objets et de fouillis).
//   Hasard figé (Math.random à graine) : deux captures du même tableau se comparent (avant / après).
//   Par défaut : chaque tableau en paysage 1280x800 et portrait 800x1280. Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const ARGS = process.argv.slice(2), FLAG = k => ARGS.includes(k), OPT = k => ARGS.includes(k) ? ARGS[ARGS.indexOf(k) + 1] : null;
const POS = ARGS.filter((a, i) => !a.startsWith('--') && !(i && ['--seed'].includes(ARGS[i - 1])));
const OUT = POS[0] || '/tmp/cherche-shots', SEED = +(OPT('--seed') || 12345);
const KEYS = [...fs.readFileSync(path.join(ROOT, 'scenes.js'), 'utf8').matchAll(/\{key:'([\w-]+)'/g)].map(m => m[1]);
const WANT = POS.slice(1).length ? POS.slice(1) : KEYS.flatMap(k => ['1280x800:' + k, '800x1280:' + k]);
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
    await pg.addInitScript(SEED => { let a = SEED; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, SEED);
    await pg.goto(url + `#s=${n}&f=0&t=${t}&r=1`);
    await pg.waitForFunction(() => { const i = document.querySelector('#bgimg'); return i && i.complete && i.naturalWidth > 0 && [...document.querySelectorAll('.item img')].every(x => x.complete); });
    await pg.waitForTimeout(1200);
    if (FLAG('--sup')) await pg.evaluate(() => {
      const G = S.G, sc = document.querySelector('#scene'), C = {g: '#2d2', air: '#7cf', water: '#25f', float: '#0ee', line: '#f22'};
      if (!G) return;
      const svg = ['<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;inset:0;width:100%;height:100%;z-index:9;pointer-events:none">'];
      for (const g of G.sup) {
        if (g.pts) svg.push(`<polyline points="${g.pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${C.line}" stroke-width="${2 + 4 * Math.min(1.5, g.kmax || .6)}"/>`);
        else {
          svg.push(`<polygon points="${g.poly.map(p => p.join(',')).join(' ')}" fill="${C[g.t]}" fill-opacity=".18" stroke="${C[g.t]}" stroke-width="2"/>`);
          for (const n of g.no) svg.push(`<polygon points="${n.poly.map(p => p.join(',')).join(' ')}" fill="#000" fill-opacity=".25" stroke="#f00"/>`);
        }
      }
      for (const it of items) if (!it.found && it.ay != null) svg.push(`<circle cx="${it.ax}" cy="${it.ay}" r="4" fill="#ff0" stroke="#000"/>`);
      svg.push('</svg>');
      sc.insertAdjacentHTML('beforeend', svg.join(''));
    });
    const f = path.join(OUT, `${size}-${KEYS[n]}${FLAG('--sup') ? '-sup' : ''}.png`);
    await pg.screenshot({ path: f });
    if (FLAG('--jpg')) {
      const j = f.replace(/\.png$/, '.jpg');
      require('child_process').execFileSync('python3', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");w,h=im.size;s=min(1,1100/w);im.resize((int(w*s),int(h*s))).save(sys.argv[2],quality=85)', f, j]);
      fs.unlinkSync(f);
    }
    console.log(f);
    await pg.close();
  }
  await b.close(); srv.close();
  console.log('VERDICT: ' + (errors ? 'FAIL' : 'OK'));
});
