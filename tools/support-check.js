// Vraisemblance du placement sur les tableaux peints : node tools/support-check.js [--only foret,ville] [--full]
//   Sur plusieurs tirages (paysage 1280x800 et portrait 800x1280 ; --full : + téléphone et tablette 4:3), vérifie :
//   - chaque objet et chaque détail a son point d'appui sur un support compatible (zone acceptée, rien qui ne vole
//     en l'air, kmax respecté, sur la ligne ou dans le polygone hors exclusions) ; un objet caché l'est derrière
//     une cachette posée sur un support de sa zone ; aucun objet n'est placé « en secours » (sans support) ;
//   - à profondeur égale (même support, même échelle à 3 % près), l'ordre des tailles vues suit celui des tailles
//     relatives (k) ; et quelques chaînes de tailles de la bibliothèque (ours > biche > renard > hérisson > coccinelle…).
//   Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http'), vm = require('vm');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const A = process.argv.slice(2), ONLY = A.includes('--only') ? A[A.indexOf('--only') + 1].split(',') : null, FULL = A.includes('--full');
const KEYS = [...fs.readFileSync(path.join(ROOT, 'scenes.js'), 'utf8').matchAll(/\{key:'([\w-]+)'/g)].map(m => m[1]);
const SIZES = FULL ? ['1280x800', '800x1280', '412x915', '915x412', '1024x768'] : ['1280x800', '800x1280'];
const RUNS = [[0, 1], [3, 7], [2, 23]];   // [palier, graine]
let bad = 0;
// chaînes de tailles (bibliothèque) : chaque emoji plus grand que le suivant
const sx = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sprites.js'), 'utf8') + ';this.SPRK=SPRK', sx);
const CHAINS = [['🐻', '🦌', '🦊', '🦔', '🐞'], ['🐘', '🦁', '🐒'], ['🦒', '🦓', '🐆'], ['🐴', '🐄', '🐖', '🐕', '🐈', '🐁'], ['🐳', '🦈', '🐬', '🐢', '🐟', '🦐'],
  ['🚌', '🚗', '🧒', '🐕'], ['🍉', '🥦', '🧁', '🍓'], ['🐓', '🐥', '🥚'], ['🦢', '🦆', '🐸'], ['🌻', '🌷']];
for (const c of CHAINS) for (let i = 1; i < c.length; i++) if (!(sx.SPRK[c[i - 1]] > sx.SPRK[c[i]])) { bad++; console.log(`TAILLES ${c[i - 1]} (${sx.SPRK[c[i - 1]]}) ≤ ${c[i]} (${sx.SPRK[c[i]]})`); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const size of SIZES) {
    const [W, H] = size.split('x').map(Number);
    const pg = await b.newPage({ viewport: { width: W, height: H } });
    pg.on('pageerror', e => { bad++; console.log('ERREUR ' + e.message); });
    await pg.goto(url);
    for (const [n, key] of KEYS.entries()) {
      if (ONLY && !ONLY.includes(key) && !ONLY.includes(String(n))) continue;
      const issues = new Set(); let stats = '';
      for (const [t, r] of RUNS) {
        await pg.evaluate(([n, t, r]) => { let a = r * 7919; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
          location.hash = `s=${n}&t=${t}&r=${r}&f=${r % 2}`; play(n); }, [n, t, r]);
        const res = await pg.evaluate(() => {
          const s = S, out = [], vm = Math.min(innerWidth, innerHeight) / 100;
          if (!s.paint) return {out: ['pas peint'], n: 0};
          const near = (g, x, y) => { for (let j = 1; j < g.pts.length; j++) { const [a, b] = [g.pts[j - 1], g.pts[j]], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
            const u = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L2));
            if (Math.hypot(a[0] + u * (b[0] - a[0]) - x, a[1] + u * (b[1] - a[1]) - y) < 2) return true; } return false; };
          const ok = (o, det) => {
            const g = o.g; if (!g) return 'sans support (placé en secours)';
            if (!g.z.includes(o.z)) return `support ${g.i} n'accepte pas la zone ${o.z}`;
            const pose = poseOf(s, o.e);
            if (g.t === 'air' && !g.free && pose !== 'fly' && !(det && LOOSE.has(o.e))) return `en l'air sans voler (support ${g.i})`;
            if (g.kmax < kOf(s, o.e)) return `trop grand pour le support ${g.i}`;
            if (g.pts ? !near(g, o.ax, o.ay) : !inPoly(g, o.ax, o.ay)) return `point d'appui hors du support ${g.i}`;
            return '';
          };
          const live = items.filter(it => !it.found);
          for (const [i,it] of live.entries()) {
            const x = it.x*s.G.W/100, y = it.y*s.G.H/100;
            for(const q of live.slice(0,i)) {
              const d = Math.hypot(x-q.x*s.G.W/100,y-q.y*s.G.H/100);
              if(d < Math.max(32,(it.V+q.V)/2+3)) out.push(`serrés ${it.e}/${q.e} ${d.toFixed(1)}px`);
            }
            if(it.t) for(const [dx,dy] of [[0,0],[8,0],[-8,0],[0,8],[0,-8]]) {
              const r=scene.getBoundingClientRect(), X=r.left+x+dx,Y=r.top+y+dy;
              if(X<r.left || X>=r.right || Y<r.top || Y>=r.bottom) continue;
              const hit=typeof pickPaint==='function'?pickPaint(X,Y):document.elementFromPoint(X,Y)?.closest('.item')?._it;
              if(hit!==it) out.push(`tape perdue ${it.e} ${dx},${dy}`);
            }
            if (it.hide) { if (!s.G.sup.some(g => g.poly && g.z.includes(it.z) && inPoly(g, it.hide.x, it.hide.y))) out.push(`${it.e} : cachette hors support`); continue; }
            const e = ok(it, false); if (e) out.push(`${it.e} : ${e}`);
          }
          const decos = [...document.querySelectorAll('#scene .deco')].map(d => d._it);
          if (decos.filter(d => d.e === '🪺').length > 3) out.push('trop de nids');
          for (const [i,d] of decos.entries()) if(d.g?.t === 'line') {
            for(const q of [...live,...decos.slice(0,i)]) if(q.g === d.g && Math.abs(q.ax-d.ax) < .575*(q.V+d.V)) out.push(`appuis serrés : ${d.e}/${q.e}`);
          }
          for (const d of decos) { const e = ok(d, true); if (e) out.push(`détail ${d.e} : ${e}`); }
          // ordre des tailles à profondeur égale (hors bornes mini/maxi, cachés exclus)
          const all = [...live.filter(it => it.g && !it.hide).map(it => ({e: it.e, g: it.g, ay: it.ay, V: it.V / it.f})), ];
          const free = o => o.V > 3.05 * vm / .85 && o.V < 21.9 * vm / 1.15;
          for (const a of all) for (const c of all) {
            if (a.g !== c.g || !free(a) || !free(c)) continue;
            if (Math.abs(a.g.s(a.ay) - c.g.s(c.ay)) > .03 * a.g.s(a.ay)) continue;
            if (kOf(s, a.e) > kOf(s, c.e) * 1.25 && a.V <= c.V) out.push(`taille : ${a.e} ≤ ${c.e} à même profondeur`);
          }
          // objets serrés aux bornes (aucune place à leur taille vraie) : signe d'un support trop petit ou d'une échelle s mal calée
          const clamp = live.filter(it => !it.hide && (it.V <= 3.01 * vm || it.V >= 21.99 * vm)).map(it => it.e);
          return {out, n: live.length, d: decos.length, clamp};
        });
        res.out.forEach(x => issues.add(x)); stats += ` ${res.n}+${res.d}${res.clamp && res.clamp.length ? '(borné:' + res.clamp.join('') + ')' : ''}`;
      }
      if (issues.size) bad++;
      console.log(`${size} ${String(n).padStart(2)} ${key.padEnd(15)}${stats} ${issues.size ? '⚠️ ' + [...issues].slice(0, 6).join(' | ') : 'OK'}`);
    }
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(bad ? `VERDICT: FAIL (${bad})` : 'VERDICT: OK');
});
