// Partie complète : node tools/play-check.js [--only 0,5,12]
// Joue chaque tableau jusqu'au bout dans Chrome sans écran, au doigt (touchscreen.tap), en 3 réglages
// (version d'origine, palier max, mode « trouve tous les … »), sur une tablette paysage et un téléphone portrait :
//  - chaque objet à trouver est touchable quelque part (pas entièrement recouvert) ;
//  - une tape sur un mauvais objet le fait gigoter et ne coche rien ;
//  - chaque bonne tape remplit une case, toutes les cases finissent cochées, ▶️ apparaît, une étoile est gagnée ;
//  - l'aide : après 10 s seul le bouton 👆 bouge ; une tape dessus allume le voile près de l'objet à chercher ;
//  - changer d'écran en plein vol n'en laisse rien (portée GSAP).
// GSAP accéléré ×20 (gsap.globalTimeline.timeScale). Dernière ligne : VERDICT: OK|FAIL (exit 1 si FAIL).
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (e) {
  console.error('playwright-core manquant : npm i playwright-core dans ~/thea-jeux'); process.exit(2);
}
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const ONLY = (i => i >= 0 ? args[i + 1].split(',').map(Number) : null)(args.indexOf('--only'));
const VIEWPORTS = [[1280, 800, 'tablette paysage'], [390, 844, 'téléphone portrait']];
const MODES = ['#t=0&f=0', '#t=3', '#t=3&a=1'];
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome',
].find(p => fs.existsSync(p));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

/* dans la page : un point de l'objet où le doigt le touche vraiment (grille 5×5), ou null */
const TAP_POINT = (sel) => {
  const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
  const r = el.getBoundingClientRect();
  for (const fy of [.5, .3, .7, .15, .85]) for (const fx of [.5, .3, .7, .15, .85]) {
    const x = r.left + r.width * fx, y = r.top + r.height * fy;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.closest('.item') === el) return { x, y };
  }
  return null;
};

(async () => {
  if (!CHROME) { console.error('Chrome introuvable (variable CHROME)'); process.exit(2); }
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: CHROME });
  let bad = 0, games = 0;
  const fail = (what, msg) => { bad++; console.log(`⚠️  ${what} : ${msg}`); };

  for (const [w, h, label] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    await page.waitForFunction(() => window.gsap && typeof SCENES !== 'undefined' && document.querySelector('.card'));
    await page.evaluate(() => { gsap.globalTimeline.timeScale(20); localStorage.clear();
      document.addEventListener('pointerdown', e => { window.__hit = e.target; }, true); });
    const n = await page.evaluate(() => SCENES.length);
    for (const i of ONLY || [...Array(n).keys()]) {
      for (const mode of MODES) {
        const what = `${label} — tableau ${i} ${mode}`;
        games++;
        const st0 = await page.evaluate(([m, i]) => { history.replaceState(null, '', m); play(i); return stars[SCENES[i].key] || 0; }, [mode, i]);
        // un mauvais objet : il gigote, rien ne se coche
        const decoy = await page.evaluate(() => { const it = items.find(x => !x.t); return it ? items.indexOf(it) : -1; });
        if (decoy >= 0) {
          const pt = await page.evaluate(([TP,k]) => {
            if(!S.paint) return eval(TP)(items[k].el);
            const r=scene.getBoundingClientRect(), it=items[k];
            return {x:r.left+it.x*r.width/100,y:r.top+it.y*r.height/100};
          }, [TAP_POINT.toString(), decoy]);
          if (pt) {
            await page.evaluate(() => { gsap.globalTimeline.timeScale(1); });   // le gigotement dure 0,55 s : le voir
            // la tape lance une animation GSAP sur CET objet (le gigotement, 0,55 s à vitesse normale)
            await page.touchscreen.tap(pt.x, pt.y);
            const r = await page.evaluate(k => ({ moved: gsap.getTweensOf(items[k].el).length > 0, res: slots.filter(s => s.reserved).length,
              hit: window.__hit === items[k].el ? 'lui' : window.__hit ? (window.__hit.textContent || window.__hit.id || window.__hit.tagName).slice(0, 12) : 'rien' }), decoy);
            await page.evaluate(() => { gsap.globalTimeline.timeScale(20); });
            if (r.res) fail(what, 'un mauvais objet a coché une case');
            if (!r.moved) fail(what, `le mauvais objet ne gigote pas (tape reçue par : ${r.hit})`);
          }
        }
        // les bons objets, un par un, dans l'ordre des cases
        const nt = await page.evaluate(() => slots.length);
        for (let k = 0; k < nt; k++) {
          const pt = await page.evaluate(TP => {
            const idx = slots.findIndex(x => !x.reserved);
            const it = S.all ? items.find(x => x.t && !x.found) : items.find(x => x.t && x.k === idx && !x.found);
            if(!it) return 'aucun objet pour la case ' + idx;
            if(!S.paint) return eval(TP)(it.el) || 'couvert ' + it.e;
            const r=scene.getBoundingClientRect(), x=it.x*r.width/100, y=it.y*r.height/100;
            // Hors du dessin de 6px, y compris sous le bord transparent d'un leurre.
            if(idx===0){
              for(const dir of [1,-1]){
                const X=x+dir*(it.m.w/2+6);
                if(X>0 && X<r.width && items.every(q=>q===it || q.found ||
                  Math.hypot(Math.max(0,Math.abs(X-q.x*r.width/100)-q.m.w/2),
                    Math.max(0,Math.abs(y-q.y*r.height/100)-q.m.h/2))>7)) return {x:r.left+X,y:r.top+y};
              }
            }
            // Viser le dessin, sans chercher de trou dans les calques voisins.
            return {x:r.left+x+(idx%2 ? (x<r.width/2 ? 8 : -8) : 0),y:r.top+y};
          }, TAP_POINT.toString());
          if (typeof pt === 'string') { fail(what, pt); break; }
          const before = await page.evaluate(() => slots.filter(s => s.reserved).length);
          await page.touchscreen.tap(pt.x, pt.y);
          const after = await page.evaluate(() => slots.filter(s => s.reserved).length);
          if (after !== before + 1) { fail(what, `tape ${k + 1} : ${after - before} case réservée`); break; }
        }
        try {
          await page.waitForFunction(() => !document.querySelector('#next').classList.contains('hidden'), null, { timeout: 3000 });
        } catch (e) { fail(what, '▶️ n\'apparaît pas'); }
        const end = await page.evaluate(i => ({
          done: slots.every(s => s.done && s.el.classList.contains('done')), st: stars[SCENES[i].key] || 0,
          flyers: document.querySelectorAll('#fly .flyer').length,
        }), i);
        if (!end.done) fail(what, 'des cases ne sont pas cochées');
        if (end.st !== st0 + 1) fail(what, `étoiles ${st0} → ${end.st}`);
        if (end.flyers) fail(what, `${end.flyers} objet(s) restés en vol`);
        // tourner la tablette pendant la fête (une fois par écran) : le fond suit l'orientation
        if (mode === MODES[0] && i === (ONLY || [0])[0]) {
          await page.setViewportSize({ width: h, height: w });
          await page.waitForTimeout(400);
          const bg = await page.evaluate(() => S.paint ? document.querySelector('#bgimg').src.split('/').pop() : null);
          if (bg && bg !== `bg-${h >= w ? 'l' : 'p'}.webp`) fail(what, `rotation pendant la fête : fond ${bg}`);
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(400);
        }
      }
      // aide : rien touché pendant 10 s (≈ 0,5 s à ×20) → seul le bouton 👆 bouge, aucun voile ;
      // une tape dessus → voile près de l'objet à chercher
      const what = `${label} — tableau ${i} aide`;
      await page.evaluate(i => { history.replaceState(null, '', '#t=0'); play(i); }, i);
      await page.waitForTimeout(1600);
      const pre = await page.evaluate(() => ({ nudge: !!document.querySelector('#act .tk-help.tk-nudge'), o: +getComputedStyle(halo).opacity }));
      if (!pre.nudge) fail(what, 'le bouton 👆 ne bouge pas après 10 s');
      if (pre.o > .05) fail(what, `un voile est venu tout seul (opacité ${pre.o.toFixed(2)})`);
      await page.click('#act .tk-help', { force: true });
      if (await page.evaluate(() => document.querySelector('#act .tk-help').classList.contains('tk-nudge'))) fail(what, 'le bouton 👆 bouge encore après la tape');
      await page.waitForTimeout(800);
      const hv = await page.evaluate(() => {
        const it = S.all ? items.find(x => x.t) : items.find(x => x.t && x.k === 0);
        const r = halo.getBoundingClientRect(), o = +getComputedStyle(halo).opacity, sc = scene.getBoundingClientRect();
        // centre du voile en % du tableau, comme it.x / it.y ; l'écart tiré est de ±3 %
        const cx = (r.left + r.width / 2 - sc.left) / sc.width * 100, cy = (r.top + r.height / 2 - sc.top) / sc.height * 100;
        return { o, w: r.width, d: Math.max(Math.abs(cx - it.x), Math.abs(cy - it.y)) };
      });
      if (hv.o < .3 || hv.w < 10) fail(what, `voile éteint (opacité ${hv.o.toFixed(2)}, ${Math.round(hv.w)} px)`);
      else if (hv.d > 3.5) fail(what, `voile à ${hv.d.toFixed(1)} % de l'objet`);
      // en plein vol, retour au menu puis nouvelle partie : rien ne doit traîner
      const left = await page.evaluate(i => {
        const it = items.find(x => x.t), r = it.el.getBoundingClientRect();
        it.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
        const flying = document.querySelectorAll('#fly .flyer').length;
        menu(); play(i);
        return { flying, fly: document.querySelectorAll('#fly .flyer').length, halo: +getComputedStyle(halo).opacity,
          done: slots.filter(s => s.reserved).length };
      }, i);
      if (left.flying !== 1) fail(`${label} — tableau ${i} vol`, 'l\'objet ne s\'envole pas');
      if (left.fly || left.done || left.halo > .01) fail(`${label} — tableau ${i} vol`, `reste après changement d'écran : ${JSON.stringify(left)}`);
    }
    if (errors.length) fail(label, 'erreurs JS : ' + [...new Set(errors)].join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`${games} parties jouées, ${bad} défaut(s)`);
  console.log(bad ? `VERDICT: FAIL (${bad})` : 'VERDICT: OK');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
