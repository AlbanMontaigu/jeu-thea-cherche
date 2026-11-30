// Contrôle hors navigateur : node tools/check.js
// Charge decor.js + decor2.js + scenes.js, construit chaque décor (et chaque ambiance
// de variante), vérifie zones / pools / cachettes. Dernière ligne : VERDICT.
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = path.join(__dirname, '..');
const ctx = {console};
vm.createContext(ctx);
const src = ['decor.js', 'decor2.js', 'sprites.js', 'scenes.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
vm.runInContext(src + '\nthis.SCENES=SCENES;this.front=front;this.LEVELS=LEVELS;this.PAL=PAL;this.FRONT=FRONT;this.DETAILS=DETAILS;this.DZONES=DZONES;this.setSeed=v=>{SEED_OFS=v;};', ctx);
let bad = 0;
const keys = new Set();
ctx.SCENES.forEach((s, i) => {
  try {
    const issues = [];
    if (keys.has(s.key)) issues.push('clé en double'); keys.add(s.key);
    const d = s.decor(s.pal);
    const f = s.hides && !s.paint ? ctx.front(s.hides, s.pal) : '';   // peint : cachettes = autocollants (vérifiés plus bas)
    const L = Object.assign({}, ctx.LEVELS[s.lvl], s);
    const zonesUsed = new Set(s.pool.map(p => p[1]));
    if (s.allZone) zonesUsed.add(s.allZone);
    (s.hides || []).forEach(h => { zonesUsed.add(h[3]); if (!ctx.FRONT[h[2]] && !(s.paint && s.paint.front[h[2]])) issues.push('cachette inconnue ' + h[2]); });
    // tableau peint : les deux orientations ont les mêmes zones, valides ; chaque objet, détail et cachette a son image
    if (s.paint) {
      const has = f => fs.existsSync(path.join(dir, 'art', 'spr', f + '.webp')), hasBg = f => fs.existsSync(path.join(dir, s.paint.dir, f + '.webp'));
      for (const o of ['l', 'p']) {
        const P = s.paint[o];
        if (!P || !hasBg('bg-' + o) || !hasBg('thumb')) { issues.push('fond peint ' + o + ' absent'); continue; }
        for (const z of zonesUsed) if (!P.zones[z]) issues.push(`zone ${z} absente (${o})`);
        for (const [k, z] of Object.entries(P.zones)) for (const r of z.r) if (r.length !== 4 || r.some(n => n < 0 || n > 100 || isNaN(n)) || r[0] >= r[1] || r[2] > r[3]) issues.push(`zone ${k} invalide (${o})`);
        for (const h of P.hides) { if (!s.paint.front[h[2]]) issues.push('cachette peinte inconnue ' + h[2]); if (!P.zones[h[3]]) issues.push('cachette hors zone ' + h[3]); }
      }
      const want = [...s.pool, ...(ctx.DETAILS[s.key] || [])].map(p => p[0]).concat(s.all ? [s.all] : []);
      for (const e of want) if (!s.paint.spr[e] || !has(s.paint.spr[e])) issues.push('autocollant manquant ' + e);
      for (const o of ['l', 'p']) for (const h of (s.paint[o] || {}).hides || []) if (!has(s.paint.front[h[2]])) issues.push('cachette sans image ' + h[2]);
    }
    const missing = [...zonesUsed].filter(z => !s.zones[z]);
    for (const [k, z] of Object.entries(s.zones)) for (const r of z.r) if (r.length !== 4 || r.some(n => n < 0 || n > 100 || isNaN(n)) || r[0] >= r[1] || r[2] > r[3]) issues.push('zone ' + k + ' invalide ' + JSON.stringify(r));
    const uniq = new Set(s.pool.map(p => p[0])).size;
    const need = s.all ? 1 : Math.min(6, L.n + 1);
    if (missing.length) issues.push('zones manquantes: ' + missing);
    if (uniq !== s.pool.length) issues.push('emoji en double dans pool');
    if (s.pool.length < need + 3) issues.push('pool trop petit');
    if (/undefined|NaN/.test(d.bg + d.anim + f)) issues.push('undefined/NaN dans le SVG');
    // détails du décor (fouillis) : présents, zones connues, jamais un objet du tableau, pas d'Unicode 15+
    const det = ctx.DETAILS[s.key], poolE = new Set(s.pool.map(p => p[0]));
    const U15 = /[\u{1FA75}-\u{1FA77}\u{1FA87}\u{1FA88}\u{1FAAD}-\u{1FAAF}\u{1FABB}-\u{1FABD}\u{1FABF}\u{1FACE}\u{1FACF}\u{1FADA}\u{1FADB}\u{1FAE8}]/u;  // 🩵🪇🪭🪻🪿🫎🫚🫨…
    if (!det || det.length < 4) issues.push('détails du décor absents');
    else for (const [e, z] of det) {
      if (!s.zones[z] && !(ctx.DZONES[s.key] || {})[z]) issues.push('détail ' + e + ' : zone inconnue ' + z);
      // peint : DZONES ignoré, chaque zone de détail est dans paint.json, dans les deux orientations
      if (s.paint) for (const o of ['l', 'p']) if (s.paint[o] && !s.paint[o].zones[z]) issues.push(`détail ${e} : zone ${z} absente (${o})`);
      if (poolE.has(e)) issues.push('détail ' + e + ' = objet du tableau');
      if (U15.test(e)) issues.push('détail ' + e + ' : emoji trop récent');
    }
    // variantes : chaque ambiance + un autre tirage
    for (const p of (s.pals || [])) {
      if (!ctx.PAL[p]) { issues.push('ambiance inconnue ' + p); continue; }
      ctx.setSeed(7); const dv = s.decor(ctx.PAL[p]); ctx.setSeed(0);
      if (/undefined|NaN/.test(dv.bg + dv.anim)) issues.push('variante ' + p + ' : undefined/NaN');
    }
    ctx.setSeed(3); const d3 = s.decor(s.pal); ctx.setSeed(0);
    if (/undefined|NaN/.test(d3.bg + d3.anim)) issues.push('tirage 3 : undefined/NaN');
    console.log(`${String(i).padStart(2)} ${s.key.padEnd(15)} lvl${s.lvl} bg=${(d.bg.length/1024).toFixed(0)}k pool=${s.pool.length} détails=${(ctx.DETAILS[s.key] || []).length} ambiances=${(s.pals || []).length} ${issues.length ? '⚠️ ' + issues.join(' | ') : 'OK'}`);
    if (issues.length) bad++;
  } catch (e) { bad++; console.log(i, s.key, 'ERREUR', e.message); }
});
console.log(`${ctx.SCENES.length} tableaux`);
console.log(bad ? `VERDICT: FAIL (${bad})` : 'VERDICT: OK');
