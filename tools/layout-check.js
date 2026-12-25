// Contrôle de mise en page : node tools/layout-check.js [--shots DIR]
// Ouvre le jeu dans Chrome sans écran, sur 7 tailles de tablette/téléphone, et vérifie :
//  - qu'AUCUN bouton du kit (🌈, plein écran, 🔄) ne flotte : ni sur le tableau, ni sur les cartes du menu ;
//  - en partie, sur les 36 tableaux (palier max, puis mode « trouve tous les … ») : les boutons du kit
//    sont DANS la barre du bas, et 🏠 / outils / cases / ▶️ ne se chevauchent pas et restent dans l'écran ;
//  - 🔄 est forcé à apparaître (on fait croire au kit que le serveur a changé).
// Dépendance de dev : playwright-core + Chrome (partagés dans ~/thea-jeux/node_modules).
// Dernière ligne : VERDICT: OK|FAIL (exit 1 si FAIL).
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (e) {
  console.error('playwright-core manquant : npm i playwright-core (ou NODE_PATH vers un node_modules qui l\'a)'); process.exit(2);
}
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const SHOTS = (i => i >= 0 ? args[i + 1] : null)(args.indexOf('--shots'));
const VIEWPORTS = [
  [1280, 800, 'tablette 16:10 paysage'], [1024, 768, 'tablette 4:3 paysage'], [1180, 820, 'iPad Air paysage'],
  [800, 1280, 'tablette 16:10 portrait'], [768, 1024, 'tablette 4:3 portrait'], [915, 412, 'téléphone paysage'], [390, 844, 'téléphone portrait'],
];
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

/* exécuté dans la page : renvoie la liste des problèmes */
const MEASURE = (mode) => {
  const issues = [], W = innerWidth, H = innerHeight;
  const R = n => n.getBoundingClientRect();
  const vis = n => { const r = R(n), cs = getComputedStyle(n); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const hit = (a, b) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5;
  const name = n => n.id ? '#' + n.id : (n.className.baseVal === undefined ? n.className : '') + ' ' + (n.textContent || '').trim().slice(0, 3);
  const kit = [...document.querySelectorAll('.tk-btn')].filter(vis);
  for (const b of kit) {
    if (getComputedStyle(b).position === 'fixed') issues.push('bouton du kit flottant : ' + name(b));
    const r = R(b);
    // dans le menu, les boutons défilent avec les cartes : sortir de l'écran en défilant est normal
    if (mode !== 'menu' && (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H)) issues.push('hors écran : ' + name(b));
  }
  // numéro de build du kit : présent, et jamais sur une carte, le tableau ou la barre de jeu
  const tag = document.querySelector('.tk-build');
  if (!tag || !vis(tag)) issues.push('numéro de build absent');
  else {
    const others = mode === 'menu' ? [...document.querySelectorAll('.card, #logo, .tk-btn')]
      : [document.querySelector('#scene'), ...document.querySelectorAll('#tools > *, .slot, #next, #act .tk-help')];
    // Une carte défilée au-dessus du conteneur overflow:auto est coupée, même si
    // getBoundingClientRect() renvoie encore sa surface hors du menu.
    const menu = document.querySelector('#menu');
    const clip = mode === 'menu' && getComputedStyle(menu).overflowY === 'auto' ? R(menu) : null;
    for (const o of others) if (o && vis(o)) {
      const r = R(o);
      const visible = clip && menu.contains(o) ? {left:r.left, right:r.right,
        top:Math.max(clip.top,r.top), bottom:Math.min(clip.bottom,r.bottom)} : r;
      if (visible.top < visible.bottom && hit(R(tag),visible)) issues.push('numéro de build sur ' + name(o));
    }
  }
  if (mode === 'menu') {
    const cards = [...document.querySelectorAll('.card, #logo')];
    for (const b of kit) for (const c of cards) if (hit(R(b), R(c))) issues.push(name(b) + ' touche la carte ' + name(c));
    if (!kit.some(b => b.classList.contains('tk-home'))) issues.push('🌈 absent du menu');
  } else {
    const bar = R(document.querySelector('#bar')), sc = R(document.querySelector('#scene'));
    for (const b of kit) {
      if (!document.querySelector('#bar').contains(b)) issues.push(name(b) + ' hors de la barre');
      if (hit(R(b), sc)) issues.push(name(b) + ' touche le tableau');
    }
    document.querySelectorAll('.tk-help').forEach(e => e.style.animation = 'none');   // dandinement du bouton d'aide : mesurer au repos
    const parts = [...document.querySelectorAll('#tools > *, .slot, #next, #act .tk-help')].filter(vis);
    for (const p of parts) {
      const r = R(p);
      if (r.left < bar.left - .5 || r.right > bar.right + .5 || r.top < bar.top - .5 || r.bottom > bar.bottom + .5) issues.push(name(p) + ' déborde de la barre');
      if (r.right > W + .5 || r.left < -.5) issues.push(name(p) + ' hors écran');
    }
    // une case écrasée par manque de place devient ovale au lieu de déborder : l'exiger ronde
    for (const sl of document.querySelectorAll('.slot')) { const r = R(sl); if (Math.abs(r.width - r.height) > 2) issues.push('case ovale ' + name(sl)); }
    // …et un bouton écrasé (▶️ réduit à 0 px de large) ne déborde pas non plus : l'exiger à peu près carré
    for (const p of parts) { const r = R(p); if (r.width < r.height * .7) issues.push(name(p) + ' écrasé (' + Math.round(r.width) + ' px de large)'); }
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++)
      if (hit(R(parts[i]), R(parts[j]))) issues.push(name(parts[i]) + ' chevauche ' + name(parts[j]));
    if (!kit.some(b => b.classList.contains('tk-home'))) issues.push('🌈 absent de la partie');
    const help = document.querySelector('#act .tk-help');
    if (help && vis(help) && R(help).width < Math.min(W, H) * .12 - 1) issues.push('bouton 👆 < 12 vmin (' + Math.round(R(help).width) + ' px)');
  }
  return issues;
};

(async () => {
  if (!CHROME) { console.error('Chrome introuvable (variable CHROME)'); process.exit(2); }
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: CHROME });
  let bad = 0, checks = 0;
  const report = (vp, what, issues) => {
    checks++;
    if (issues.length) { bad++; console.log(`⚠️  ${vp} — ${what} : ${[...new Set(issues)].join(' | ')}`); }
  };
  for (const [w, h, label] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    await page.waitForFunction(() => window.TheaKit && document.querySelector('.tk-home'));
    await page.waitForTimeout(400);  // 1re signature du kit
    // 🔄 : le serveur annonce un autre numéro de build → visibilitychange → le kit voit la différence
    await page.route(u => /[?&]tk=/.test(u.search), r => r.fulfill({ status: 200, contentType: 'text/html', body: '<meta name="thea-build" content="20990101-0000-autre">' }));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    try { await page.waitForSelector('.tk-upd', { timeout: 3000 }); } catch (e) { report(label, '🔄', ['le bouton 🔄 n\'apparaît pas']); }
    report(label, 'menu', await page.evaluate(MEASURE, 'menu'));
    await page.evaluate(() => { const m = document.querySelector('#menu'); m.scrollTop = m.scrollHeight; });
    report(label, 'menu défilé', await page.evaluate(MEASURE, 'menu'));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${w}x${h}-menu.png`) });
    const n = await page.evaluate(() => SCENES.length);
    for (const force of ['#t=3', '#t=3&a=1']) {
      for (let i = 0; i < n; i++) {
        await page.evaluate(([f, i]) => { history.replaceState(null, '', f); play(i); }, [force, i]);
        report(label, `tableau ${i} ${force} en partie (👆)`, await page.evaluate(MEASURE, 'game'));
        await page.evaluate(() => document.querySelector('#next').classList.remove('hidden'));
        report(label, `tableau ${i} ${force}`, await page.evaluate(MEASURE, 'game'));
      }
    }
    // (plus de test « 🌈 armé » : depuis le 29/11/2026 une tape sur 🌈 quitte le jeu, il ne grossit plus)
    await page.evaluate(() => { history.replaceState(null, '', '#t=3&a=1'); play(0); });
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${w}x${h}-jeu.png`) });
    if (errors.length) report(label, 'erreurs JS', errors);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`${checks} écrans contrôlés, ${bad} en défaut`);
  console.log(bad ? `VERDICT: FAIL (${bad})` : 'VERDICT: OK');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
