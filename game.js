/* Cherche et trouve — moteur (écrans, variantes, placement, indices, envol, fête).
   Contenu : scenes.js ; dessins : decor.js, decor2.js. Framework : docs/FRAMEWORK.md.

   Règle du moteur : tout ce qu'un écran lance avec GSAP (animations, attentes) vit dans sa portée
   `ctx` (gsap.context) et s'arrête d'un coup en changeant d'écran (enter()). Ce qui naît d'une tape
   passe par within(fn). Jamais de setTimeout. */
gsap.registerPlugin(MotionPathPlugin);

const $ = s => document.querySelector(s);
const scene = $('#scene'), halo = $('#halo'), targetsEl = $('#targets'), nextBtn = $('#next');
let cur = 0, slots = [], items = [], done = false, S = null;
const KEY = 'cherche-stars-v2';
let stars = {};
try { stars = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}

const vmin = () => Math.min(innerWidth, innerHeight) / 100;

/* ---------- Portée d'un écran ---------- */
let ctx = null;
function enter(){
  if(ctx) ctx.revert();                 // annule animations, attentes et danse de l'écran précédent
  ctx = gsap.context(() => {});
  $('#fly').innerHTML = '';             // un objet encore en vol
  if(typeof confetti === 'function' && confetti.reset) confetti.reset();
}
const within = fn => ctx.add(fn);

gsap.set(halo, {xPercent: -50, yPercent: -50});   // centré sur son point (hors portée : permanent)

/* Le décor fixe devient une image (rendu une seule fois, léger pour la tablette) ;
   seuls les éléments animés restent en SVG vivant. */
const ART = {};
function art(i, v = {}){
  const k = i + '|' + (v.pal || '') + '|' + (v.seed || 0);
  if(!ART[k]){
    const s = SCENES[i];
    if(s.paint) return ART[k] = {src: s.paint.dir + '/thumb.webp', anim: ''};   // tableau peint : miniature de l'image paysage
    SEED_OFS = v.seed || 0;
    const d = s.decor(v.pal ? PAL[v.pal] : s.pal);
    SEED_OFS = 0;
    ART[k] = {src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.bg), anim: d.anim};
  }
  return ART[k];
}
const cfg = s => Object.assign({}, LEVELS[s.lvl], s);

/* ---------- Tableaux peints (scenes.js, PAINT_*) ----------
   Le fond est recadré « cover » (jamais étiré) : l'image de l'orientation de l'écran, centrée, déborde d'un côté.
   Zones et cachettes sont données en % de l'image : paintMap les ramène en % de la scène et les rogne à la partie
   visible. Un objet ou un détail est un autocollant (<img>) dont la taille suit font-size, comme un emoji. */
const orient = (W, H) => W >= H ? 'l' : 'p';
function glyph(s, e){
  const f = s.paint && s.paint.spr[e];
  return f ? `<img src="art/spr/${f}.webp" alt="" draggable="false">` : e;   // bibliothèque commune
}
// m : marge en px gardée au bord de la scène (un objet est centré sur son point : sans elle il dépasse du cadre)
function paintMap(paint, W, H, m){
  const P = paint[orient(W, H)], k = Math.max(W / P.w, H / P.h), dw = P.w * k, dh = P.h * k;
  const X = x => ((W - dw) / 2 + x / 100 * dw) / W * 100, Y = y => ((H - dh) / 2 + y / 100 * dh) / H * 100;
  const mx = m / W * 100, my = m / H * 100, cut = (a, mg) => Math.min(100 - mg, Math.max(mg, a));
  const rect = r => [cut(X(r[0]), mx), cut(X(r[1]), mx), cut(Y(r[2]), my), cut(Y(r[3]), my)];
  const zones = {};
  for(const [key, z] of Object.entries(P.zones)){
    let r = z.r.map(rect).filter(q => q[1] - q[0] >= 2 && q[3] - q[2] >= 1);
    if(!r.length) r = [rect(z.r[0])].map(q => [q[0], Math.max(q[1], q[0] + 2), q[2], Math.max(q[3], q[2] + 1)]);   // zone rognée : un mince bandeau au bord
    zones[key] = {r, avoid: z.avoid && z.avoid.map(q => [X(q[0]), X(q[1]), Y(q[2]), Y(q[3])])};
  }
  const hides = P.hides.map(h => [X(h[0]), Y(h[1]), h[2], h[3]]).filter(h => h[0] > 6 && h[0] < 94 && h[1] > 10 && h[1] < 97);
  return {zones, hides};
}

/* ---------- Variantes : chaque partie d'un même tableau est différente ----------
   - miroir : le décor est retourné gauche/droite (zones et cachettes suivent)
   - ambiance : jour / coucher de soleil / automne / neige / nuit selon le tableau
   - tirage : herbes, fleurs, nuages, étoiles redistribués
   - cachettes déplacées de quelques pourcents
   - palier (toutes les 2 étoiles) : plus d'objets, un peu plus petits, plus cachés
   - mode surprise « trouve tous les … » à partir du palier 1
   La toute première partie d'un tableau reste la version d'origine. */
function variant(s){
  const st = stars[s.key] || 0, h = location.hash, q = k => (h.match(new RegExp('[#&]' + k + '=([\\w-]+)')) || [])[1];
  const v = st === 0 ? {flip:false, pal:null, seed:0} :
    {flip: Math.random() < .5, pal: s.pals ? s.pals[Math.random()*s.pals.length|0] : null, seed: 1 + (Math.random()*40|0)};
  v.tier = Math.min(3, Math.floor(st / 2));
  v.all = v.tier >= 1 && !s.all && Math.random() < .2;
  // forçage pour les tests : #s=3&f=1&p=snow&t=2&r=5&a=1
  if(q('f')) v.flip = q('f') === '1';
  if(q('p')) v.pal = q('p');
  if(q('t')) v.tier = +q('t');
  if(q('r')) v.seed = +q('r');
  if(q('a')) v.all = q('a') === '1';
  return v;
}
/* Zones et cachettes de la partie, en % de la scène (W×H px), miroir compris. Un tableau peint les
   recalcule à chaque changement de taille (l'image et son recadrage changent avec l'orientation). */
function geom(c, s, v, W, H){
  const src = s.paint ? paintMap(s.paint, W, H, c.size * .6 * vmin()) : s, F = x => v.flip ? 100 - x : x;
  const fr = r => v.flip ? [100 - r[1], 100 - r[0], r[2], r[3]] : r;
  c.zones = {};
  for(const [k, z] of Object.entries(src.zones)) c.zones[k] = {r: z.r.map(fr), avoid: z.avoid && z.avoid.map(fr)};
  c.dzones = {};   // zones propres aux détails du décor (branches, fond de l'eau…), en miroir aussi
  // peint : tout est dans paint.json
  for(const [k, z] of Object.entries(s.paint ? {} : s.dzones || DZONES[s.key] || {})) c.dzones[k] = {r: z.r.map(fr)};
  c.hides = (src.hides || []).map(h => [Math.min(94, Math.max(6, F(h[0]) + (v.seed ? Math.random()*8 - 4 : 0))), h[1], h[2], h[3]]);
  if(s.paint) c.G = supGeom(s.paint, W, H, v.flip);   // supports (branches, sol, étagères…) en px de la scène
}
function setup(s, v, W, H){
  const c = cfg(s);
  c.v = v;
  c.pal = v.pal ? PAL[v.pal] : s.pal;
  c.d = s.d || (LEVELS[s.lvl].d + v.tier * 3);
  c.size = (s.size || LEVELS[s.lvl].size) * (1 - v.tier * .05);
  geom(c, s, v, W, H);   // après la taille : un tableau peint garde une marge d'un demi-objet au bord
  c.hideTarget = Math.min(.85, (s.hideTarget || LEVELS[s.lvl].hideTarget) + v.tier * .1);
  c.det = (s.det || LEVELS[s.lvl].det) + v.tier * 6;   // détails du décor (fouillis), plus nombreux à chaque palier
  c.detFront = Math.min(.5, (s.detFront ?? LEVELS[s.lvl].detFront) + (v.tier ? .05 * v.tier : 0));
  if(!s.all) c.n = Math.min(6, (s.n || LEVELS[s.lvl].n) + (v.tier >= 2 ? 1 : 0));
  if(v.all){
    // la zone la plus grande accueille la série à retrouver
    const area = z => c.zones[z].r.reduce((a, r) => a + (r[1]-r[0])*(r[3]-r[2]), 0);
    const zs = [...new Set(s.pool.map(e => e[1]))].sort((a, b) => area(b) - area(a));
    const cand = s.pool.filter(e => e[1] === zs[0]);
    const pick = cand[Math.random()*cand.length|0];
    Object.assign(c, {all: pick[0], allZone: pick[1], count: Math.min(6, 3 + v.tier)});
  }
  return c;
}

function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];} return a; }

/* ---------- Sons (synthé doux, pas de voix ; gardés tels quels, FRAMEWORK § 7) ---------- */
let ac = null;
function audio(){
  if(!ac){ try{ ac = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  if(ac && ac.state === 'suspended') ac.resume();
}
function tone(f1,f2,dur,type='sine',delay=0,vol=.18){
  if(!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur+.05);
}
const sfx = {
  found(){ tone(500,1100,.15); },
  check(){ tone(1320,1320,.3,'triangle',0,.15); tone(1760,1760,.25,'triangle',.08,.1); },
  boop(){ tone(330,240,.18,'sine',0,.12); tone(260,320,.16,'sine',.17,.1); },
  win(){ [523,659,784,1047].forEach((f,i)=>tone(f,f,.35,'triangle',i*.14,.18)); tone(1047,1568,.7,'sine',.62,.12); },
};

// Plus de plein écran automatique en lançant un tableau (Alban, 07/12/2026) : seul le bouton ⛶ du kit y fait passer.

/* ---------- Menu ---------- */
function menu(){
  enter(); done = true; aide.stop();
  if(window.TheaKit){ TheaKit.dock($('#mtools')); }
  $('#game').classList.add('hidden'); $('#menu').classList.remove('hidden');
  const c = $('#cards'); c.innerHTML = '';
  // 🎲 : un tableau au hasard, dans une variante au hasard
  const dice = document.createElement('button'); dice.className = 'card dice';
  dice.innerHTML = '<span class="ic">🎲</span>';
  dice.onclick = () => { audio(); play(Math.random()*SCENES.length|0); };
  c.appendChild(dice);
  SCENES.forEach((s,i) => {
    const b = document.createElement('button'); b.className = 'card';
    const all = stars[s.key]||0, n = Math.min(all, 3);
    const st = '⭐'.repeat(n) + '<span class="off">' + '⭐'.repeat(3-n) + '</span>';
    const lvl = [1,2,3].map(k => `<i class="${k<=s.lvl?'':'o'}"></i>`).join('');
    const crown = all >= 6 ? '<span class="crown">👑</span>' : '';
    b.innerHTML = `<img alt=""><span class="ic">${s.icon}</span><span class="lvl">${lvl}</span>${crown}<span class="st">${st}</span>`;
    b.onclick = () => { audio(); play(i); };
    c.appendChild(b);
    // miniatures en différé pour ne pas bloquer l'ouverture
    within(() => gsap.delayedCall(.03 + i*.025, () => { b.querySelector('img').src = art(i).src; }));
  });
}

/* ---------- Placement ---------- */
function place(zone, W, H, placed, minPx){
  const rects = zone.r, areas = rects.map(r => Math.max(1,(r[1]-r[0])*(r[3]-r[2]))), tot = areas.reduce((a,b)=>a+b,0);
  let best = null, bestD = -1;
  for(let t=0; t<140; t++){
    let k = Math.random()*tot, ri = 0; while(ri < rects.length-1 && k > areas[ri]) { k -= areas[ri]; ri++; }
    const r = rects[ri];
    const x = r[0] + Math.random()*(r[1]-r[0]), y = r[2] + Math.random()*(r[3]-r[2]);
    if(zone.avoid && zone.avoid.some(a => x>a[0] && x<a[1] && y>a[2] && y<a[3])) continue;
    let d = Infinity;
    for(const p of placed) d = Math.min(d, Math.hypot((x-p.x)/100*W, (y-p.y)/100*H));
    if(d >= minPx) return {x,y};
    if(d > bestD){ bestD = d; best = {x,y}; }
  }
  return best || {x:(rects[0][0]+rects[0][1])/2, y:(rects[0][2]+rects[0][3])/2};
}

/* ---------- Partie ---------- */
function play(i){
  enter();
  cur = i; done = false;
  const v = variant(SCENES[i]);
  $('#menu').classList.add('hidden'); $('#game').classList.remove('hidden');
  if(window.TheaKit){ TheaKit.dock($('#tools')); }
  nextBtn.classList.add('hidden');
  const R = scene.getBoundingClientRect(), W = R.width, H = R.height;
  const s = S = setup(SCENES[i], v, W, H);
  const a = art(i, v);
  $('#bgimg').src = s.paint ? paintBg(W, H) : a.src;
  $('#bgimg').classList.toggle('paint', !!s.paint);
  scene.style.setProperty('--teinte', s.paint ? s.paint.teinte : '');   // autocollants fondus dans la lumière du tableau
  if(s.paint) ['l', 'p'].forEach(o => { new Image().src = `${s.paint.dir}/bg-${o}.webp`; });   // l'autre orientation prête si on tourne
  $('#animwrap').innerHTML = a.anim;
  $('#bgimg').classList.toggle('flip', v.flip); $('#animwrap').classList.toggle('flip', v.flip);
  scene.querySelectorAll('.item, .deco').forEach(e => e.remove());
  targetsEl.innerHTML = '';

  let targets, rest;
  if(s.all){ targets = Array(s.count).fill([s.all, s.allZone]); rest = shuffle(s.pool.filter(e => e[0] !== s.all)); }
  else { const p = shuffle(s.pool.slice()); targets = p.slice(0, s.n); rest = p.slice(s.n); }
  const list = targets.map((e,k) => ({e:e[0], z:e[1], t:true, k}));
  // zmax (scenes.js) : nombre maxi d'objets d'une zone (une route ne tient que quelques véhicules à leur vraie taille)
  const inZ = z => list.filter(x => x.z === z).length;
  for(let k=0, j=0; k<s.d && j<s.d*3; j++){ const e = rest[j % rest.length];
    if(s.zmax && s.zmax[e[1]] !== undefined && inZ(e[1]) >= s.zmax[e[1]]) continue;
    list.push({e:e[0], z:e[1], t:false}); k++; }

  items = list.map(it => {
    const el = document.createElement('span');
    el.className = 'item'; el.innerHTML = glyph(s, it.e);
    const easy = it.t && s.lvl < 2;
    // peint : un animal tient debout sur le sol (± 4°, seul ce qui vole penche) et regarde d'un côté ou de l'autre
    const tilt = s.paint ? (poseOf(s, it.e) === 'fly' ? 12 : 3) : easy ? 0 : 14;
    const rot = +((Math.random()*2-1) * tilt).toFixed(1);
    const mir = Math.random() < (s.paint ? .5 : it.t ? (s.lvl >= 2 ? .3 : 0) : .4) ? -1 : 1;
    // pose de repos : centré sur son point, penché, parfois en miroir (le gigotement y revient)
    gsap.set(el, {xPercent: -50, yPercent: -50, rotation: rot, scaleX: mir});
    // f : taille propre (les cibles faciles et les objets cachés gardent la taille pleine). Tableau peint : une
    // cible a la même taille que les autres objets, elle ne doit pas se repérer à sa taille (Alban, 29/11/2026) ;
    // l'échelle naturelle (paint.k, perspective) fait le reste, d'où un écart aléatoire plus faible
    Object.assign(it, {el, found:false, rot, mir, f: s.paint ? .9 + Math.random()*.2 : easy ? 1 : .8 + Math.random()*.35});
    el._it = it;
    return it;
  });
  arrange(W, H);

  slots = targets.map(e => {
    const d = document.createElement('div'); d.className = 'slot'; d.innerHTML = `<span class="e">${glyph(s, e[0])}</span>`;
    targetsEl.appendChild(d); return {el:d, done:false, reserved:false};
  });
  updateCurrent(); armHints();
}
const paintBg = (W, H) => `${S.paint.dir}/bg-${orient(W, H)}.webp`;

/* Place les objets pas encore trouvés, les cachettes et le fouillis dans la scène (W×H px). Appelé au début de
   la partie, et de nouveau pour un tableau peint quand l'écran change de taille ou d'orientation. */
function arrange(W, H){
  if(S.paint) return arrangePaint(W, H);
  const s = S, live = items.filter(it => !it.found);
  const minPx = s.size/100 * Math.min(innerWidth, innerHeight) * 1.0;
  const placed = [];
  scene.querySelectorAll('.deco').forEach(e => e.remove());
  /* Cachettes : un objet dépasse à moitié de derrière un buisson, un rocher, un panier… */
  const hidden = new Map();
  shuffle((s.hides||[]).slice()).forEach(h => {
    const free = live.filter(it => !hidden.has(it) && it.z === h[3]);
    const tgt = Math.random() < s.hideTarget ? free.find(it => it.t) : null;
    const it = tgt || shuffle(free.filter(x => !x.t))[0];
    if(it) hidden.set(it, {x:h[0] + (Math.random()*4-2), y:h[1] - 4});
  });
  $('#frontwrap').innerHTML = s.hides.length ? front(s.hides, s.pal) : '';   // premier plan des cachettes (SVG du décor)
  hidden.forEach(p => placed.push(p));
  live.forEach(it => {   // les cibles d'abord : elles ont les meilleures places
    const pos = hidden.get(it) || place(s.zones[it.z], W, H, placed, minPx);
    if(!hidden.has(it)) placed.push(pos);
    it.el.style.left = pos.x + '%'; it.el.style.top = pos.y + '%';
    it.el.style.fontSize = s.size * (hidden.has(it) ? 1 : it.f) + 'vmin';
    it.x = pos.x; it.y = pos.y;
  });
  shuffle(live.slice()).forEach(it => scene.insertBefore(it.el, $('#frontwrap')));
  // un objet à trouver n'est jamais entièrement recouvert par un autre (petit écran, palier max) : il passe devant
  for(let pass = 0; pass < 2; pass++)
    live.filter(it => it.t && !touchable(it.el)).forEach(it => scene.insertBefore(it.el, $('#frontwrap')));
  decorate(s, W, H, minPx);
}

/* ---------- Tableaux peints : supports (Alban, 25/12/2026 : « pas d'écureuil qui flotte en l'air ») ----------
   Chaque fond a, par orientation, ses SUPPORTS (paint.json « sup », en % de l'image) : là où une chose peut
   vraiment être posée. Un objet, un détail ou une cachette n'est jamais ailleurs.
     t  : g (sol, polygone « p » ou rectangle « r »), line (branche, étagère, rebord, toit : polyligne « l »),
          air (seul ce qui vole : SPRPOSE fly), water (sous l'eau : on y nage), float (surface de l'eau)
     z  : zones du pool / de DETAILS acceptées ; kmax : taille relative maximale (branche fine : pas d'ours)
     s  : échelle = taille en % de la hauteur de l'image d'un objet de taille relative 1 (un adulte debout) à cet
          endroit, nombre ou [[y, s], …] (interpolé selon y) ; calée sur le décor peint voisin (banc, porte…)
     no : exclusions, rectangle [x0, x1, y0, y1] ou polygone (ruisseau, banc…) ; free : air sans pesanteur (espace)
   Ancrage : bas réel de l'autocollant (SPRB) sur le sol ou la ligne ; centre en l'air et sous l'eau ; ligne de
   flottaison en surface ; haut sous une branche pour ce qui pend (hang). Taille vue = s × k (SPRK, paint.k) × g
   (paint.g, défaut 1) : à profondeur égale, l'ordre des tailles est celui de la vie. Seule la zone de tape a un
   minimum (minTap) ; une place où l'objet serait illisible (< MINV) est refusée, il va plus devant. */
const MINV = 3, MINV_D = 2, MAXV = 22;   // taille vue mini (objet, détail) et maxi, en vmin : hors de ces bornes, la place est refusée
const poseOf = (s, e) => (typeof SPRPOSE !== 'undefined' && SPRPOSE[s.paint.spr[e]]) || '';
const kOf = (s, e) => s.paint.k[e] || .5;
function supGeom(paint, W, H, flip){
  const o = orient(W, H), P = paint[o], k = Math.max(W / P.w, H / P.h), dw = P.w * k, dh = P.h * k;
  const ox = (W - dw) / 2, oy = (H - dh) / 2;
  const X = x => { const v = ox + x / 100 * dw; return flip ? W - v : v; }, Y = y => oy + y / 100 * dh;
  const sfn = sv => {   // échelle (px par unité de taille relative) à la hauteur y (px de la scène)
    const tab = typeof sv === 'number' ? [[0, sv]] : sv;
    return y => { const yi = (y - oy) / dh * 100; let v = tab[0][1];
      for(let i = 0; i < tab.length; i++){
        if(yi >= tab[i][0]) v = tab[i][1];
        if(i && yi >= tab[i-1][0] && yi < tab[i][0]) { const a = tab[i-1], b = tab[i]; v = a[1] + (b[1]-a[1]) * (yi-a[0]) / (b[0]-a[0]); }
      }
      return v / 100 * dh; };
  };
  const sup = (P.sup || []).map((q, i) => {
    const t = q.t || 'g', g = {i, t, z: q.z || [], kmax: q.kmax, free: !!q.free, s: sfn(q.s)};
    if(t === 'line'){
      g.pts = q.l.map(p => [X(p[0]), Y(p[1])]);
      g.len = 0; g.cum = [0];
      for(let j = 1; j < g.pts.length; j++){ g.len += Math.hypot(g.pts[j][0]-g.pts[j-1][0], g.pts[j][1]-g.pts[j-1][1]); g.cum.push(g.len); }
      g.x0 = Math.min(...g.pts.map(p => p[0])); g.x1 = Math.max(...g.pts.map(p => p[0]));
      const vis = Math.max(0, Math.min(W, g.x1) - Math.max(0, g.x0)) / Math.max(1, g.x1 - g.x0);
      g.w = g.len * vis * g.s(g.pts[0][1]) * .5;
    } else {
      const poly = q.p || [[q.r[0], q.r[2]], [q.r[1], q.r[2]], [q.r[1], q.r[3]], [q.r[0], q.r[3]]];
      g.poly = poly.map(p => [X(p[0]), Y(p[1])]);
      // exclusions : rectangle [x0, x1, y0, y1] ou polygone [[x, y], …] (ruisseau, banc, mare…)
      g.no = (q.no || []).map(r => Array.isArray(r[0]) ? {poly: r.map(p => [X(p[0]), Y(p[1])])} :
        {poly: [[X(r[0]), Y(r[2])], [X(r[1]), Y(r[2])], [X(r[1]), Y(r[3])], [X(r[0]), Y(r[3])]]});
      const xs = g.poly.map(p => p[0]), ys = g.poly.map(p => p[1]);
      g.bb = [Math.max(0, Math.min(...xs)), Math.min(W, Math.max(...xs)), Math.max(0, Math.min(...ys)), Math.min(H, Math.max(...ys))];
      let ar = 0; for(let j = 0, n = g.poly.length; j < n; j++){ const a = g.poly[j], b = g.poly[(j+1) % n]; ar += a[0]*b[1] - b[0]*a[1]; }
      const bba = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) || 1;
      g.w = Math.max(0, g.bb[1] - g.bb[0]) * Math.max(0, g.bb[3] - g.bb[2]) * Math.abs(ar / 2) / bba;
    }
    return g;
  });
  const hides = (P.hides || []).map(h => ({x: X(h[0]), y: Y(h[1]), form: h[2], z: h[3]}));
  return {sup, hides, dh, W, H};
}
function inPoly(g, x, y){
  let c = false;
  for(let i = 0, j = g.poly.length - 1; i < g.poly.length; j = i++){
    const [xi, yi] = g.poly[i], [xj, yj] = g.poly[j];
    if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c && !(g.no || []).some(n => inPoly(n, x, y));
}
// point d'un support : au hasard, ou près d'un voisin (near : {x, y} ancre, r rayon px)
function supPoint(g, near){
  if(g.t === 'line'){
    let d = near ? null : Math.random() * g.len;
    if(near){   // abscisse curviligne du voisin, ± r
      let best = 1e9;
      for(let j = 1; j < g.pts.length; j++){ const a = g.pts[j-1], b = g.pts[j], L = g.cum[j] - g.cum[j-1] || 1;
        const u = Math.max(0, Math.min(1, ((near.x-a[0])*(b[0]-a[0]) + (near.y-a[1])*(b[1]-a[1])) / (L*L)));
        const dd = Math.hypot(a[0] + u*(b[0]-a[0]) - near.x, a[1] + u*(b[1]-a[1]) - near.y);
        if(dd < best){ best = dd; d = g.cum[j-1] + u*L; } }
      d = Math.max(0, Math.min(g.len, d + (Math.random() < .5 ? -1 : 1) * near.r * (.6 + Math.random()*.5)));
    }
    let j = 1; while(j < g.pts.length - 1 && g.cum[j] < d) j++;
    const a = g.pts[j-1], b = g.pts[j], u = (d - g.cum[j-1]) / ((g.cum[j] - g.cum[j-1]) || 1);
    return {x: a[0] + u*(b[0]-a[0]), y: a[1] + u*(b[1]-a[1])};
  }
  for(let t = 0; t < 24; t++){
    const p = near ? {x: near.x + (Math.random() < .5 ? -1 : 1) * near.r * (.6 + Math.random()*.5), y: near.y + near.r * (.05 + Math.random()*.3)}
      : {x: g.bb[0] + Math.random() * (g.bb[1] - g.bb[0]), y: g.bb[2] + Math.random() * (g.bb[3] - g.bb[2])};
    if(inPoly(g, p.x, p.y)) return p;
    if(near) return null;
  }
  return null;
}
// tient sur la ligne : l'objet ne déborde pas de plus d'un tiers au-delà du bout de la branche ou de l'étagère
const fitsLine = (g, x, w) => x - w * .2 >= g.x0 && x + w * .2 <= g.x1 && w <= (g.x1 - g.x0) * 1.3;
/* Mesures d'un autocollant à la taille vue V (px, plus grande dimension de sa partie opaque) : corps de police F
   (≥ boxMin, la zone de tape), réduction kk de l'image (--k), et décalages de sa boîte opaque depuis le centre. */
function metrics(name, V, boxMin){
  const b = (typeof SPRB !== 'undefined' && SPRB[name]) || [1, 0, 0, 1, 1];
  const a = b[0], rw = a > 1.4/1.2 ? 1.4 : 1.2 * a, rh = a > 1.4/1.2 ? 1.4 / a : 1.2;   // <img> 1.4em × 1.2em, contain
  const D = Math.max(rw * (b[3] - b[1]), rh * (b[4] - b[2]));
  const F = Math.max(boxMin, V / D), kk = V / (D * F), e = kk * F;
  return {F, kk, cx: e * rw * ((b[1] + b[3]) / 2 - .5), top: e * rh * (b[2] - .5), bot: e * rh * (b[4] - .5),
    w: e * rw * (b[3] - b[1]), h: e * rh * (b[4] - b[2]), bw: 1.4 * F, bh: 1.2 * F};
}
// centre de l'élément pour que son ancre (bas, centre, flottaison, haut) soit sur le point du support
function anchorAt(g, pose, m, p, mir){
  const fy = g.t === 'air' || g.t === 'water' ? (m.top + m.bot) / 2 : g.t === 'float' ? m.top + .72 * (m.bot - m.top)
    : pose === 'hang' && g.t === 'line' ? m.top : m.bot;
  return {x: p.x - mir * m.cx, y: p.y - fy};
}
// supports qui acceptent cet emoji de cette zone : ce qui ne vole pas n'est jamais en l'air ; ce qui vole y va de préférence
function supsFor(s, G, e, z, isDet){
  const pose = poseOf(s, e), k = kOf(s, e), fly = pose === 'fly' || (isDet && LOOSE.has(e));
  let L = G.sup.filter(g => g.w > 0 && g.z.includes(z) && (g.t !== 'air' || fly || g.free) && (pose !== 'hang' || g.t === 'line') && !(g.kmax < k));
  if(fly && !isDet && L.some(g => g.t === 'air')) L = L.filter(g => g.t === 'air');
  return L;
}
const pickW = L => { let r = Math.random() * L.reduce((a, g) => a + g.w, 0); for(const g of L){ r -= g.w; if(r <= 0) return g; } return L[L.length-1]; };
/* Place un objet ou un détail : o = {e, z, f, mir, det, near?} → {g, ax, ay, x, y (centre px), V, m} ou null.
   Refuse : hors d'un support compatible, trop petit (illisible), hors cadre ; puis prend la place la plus libre. */
// Espacer les silhouettes et réserver un noyau de tape distinct, même pour les petits objets.
function clearPair(x,y,V,m,q,detail){
  const dx=Math.abs(x-q.cx), dy=Math.abs(y-q.cy), gap=detail ? 2 : 4;
  return Math.hypot(dx,dy) >= Math.max(detail ? 0 : 34, (V+q.V)/2+gap) &&
    (dx >= (m.w+q.m.w)/2+gap || dy >= (m.h+q.m.h)/2+gap);
}
function placeOn(s, o, placed){
  const G = s.G, vm = vmin(), L = supsFor(s, G, o.e, o.z, o.det), name = s.paint.spr[o.e], k = kOf(s, o.e);
  if(!L.length) return null;
  const box = o.det ? 0 : s.paint.minTap * vm, floor = (o.det ? MINV_D : MINV) * vm, tier = 1 - s.v.tier * .05, gg = s.paint.g || 1;
  for(let t = 0; t < (o.det ? 30 : 160); t++){
    const nb = o.near && o.near.length && Math.random() < .5 ? o.near[Math.random()*o.near.length|0] : null;
    const g = nb ? nb.g : pickW(L);
    if(nb && !L.includes(g)) continue;
    const p = supPoint(g, nb && {x: nb.ax, y: nb.ay, r: nb.V * .7});
    if(!p) continue;
    let V = g.s(p.y) * k * o.f * tier * gg;
    // trop petit ici (trop au fond) : il va plus devant ; trop grand (tout devant, il cacherait la scène) : plus au fond
    if((V < floor || V > MAXV * vm) && t < (o.det ? 30 : 120)) continue;
    V = Math.min(MAXV * vm, Math.max(floor, V));
    const m = metrics(name, V, box);
    if(g.t === 'line' && !fitsLine(g, p.x, m.w)) continue;
    // Sur un rebord, omettre le détail facultatif plutôt que masquer les appuis voisins.
    if(o.det && g.t === 'line' && placed.some(q => q.g === g && Math.abs(q.ax - p.x) < 1.15 * (V + q.V) / 2)) continue;
    const c = anchorAt(g, poseOf(s, o.e), m, p, o.mir);
    const mg = .5 * vm, cy = c.y + (m.top + m.bot) / 2, cx = c.x + o.mir * m.cx;   // centre de la partie vue
    // l'emprise aussi : les deux pieds sur le sol (pas un rondin à cheval sur le ruisseau), le corps dans l'air ou l'eau
    if(g.poly && (g.t === 'g' || g.t === 'float' ? !inPoly(g, p.x - m.w * .35, p.y) || !inPoly(g, p.x + m.w * .35, p.y)
      : [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([a, b]) => !inPoly(g, cx + a * m.w * .3, cy + b * m.h * .3)))) continue;
    if(cx - m.w/2 < mg || cx + m.w/2 > G.W - mg || cy - m.h/2 < mg || cy + m.h/2 > G.H - mg) continue;
    if(!o.det && (c.x < m.bw * .3 || c.x > G.W - m.bw * .3 || c.y < m.bh * .3 || c.y > G.H - m.bh * .3)) continue;   // la zone de tape reste dans la scène
    if(placed.some(q => !clearPair(cx,cy,V,m,q,o.det))) continue;
    if(o.clear && !o.clear(cx, cy)) continue;
    const res = {g, ax: p.x, ay: p.y, x: c.x, y: c.y, cx, cy, V, m};
    return res;
  }
  return null;
}
// échelle au pied d'une cachette : le support de sol de sa zone qui la contient, sinon le plus proche
function hideScale(G, h){
  const L = G.sup.filter(g => g.z.includes(h.z) && g.t !== 'air');
  const g = L.find(g => g.poly && inPoly(g, h.x, h.y)) || L[0];
  return g ? g.s(h.y) : .1 * G.dh;
}
function arrangePaint(W, H, retry=0){
  const s = S, G = s.G, vm = vmin(), live = items.filter(it => !it.found), placed = [];
  scene.querySelectorAll('.deco').forEach(e => e.remove());
  /* Cachettes : posées par leur bas sur le sol ; l'objet caché se tient juste derrière, à la même profondeur,
     et le buisson fait 60 % de sa hauteur (il en dépasse à moitié). */
  const hidden = new Map(), fronts = [], gg = s.paint.g || 1, tier = 1 - s.v.tier * .05;
  shuffle(G.hides.filter(h => h.x > W * .06 && h.x < W * .94 && h.y > H * .1 && h.y < H * .98)).forEach(h => {
    if(retry >= 3) return;
    const sc = hideScale(G, h) * gg, fname = s.paint.front[h.form], fb = SPRB[fname] || [1, 0, 0, 1, 1];
    // seul ce qui dépasse d'un buisson à sa taille (≥ 35 % d'un adulte à cette profondeur) s'y cache
    const size = it => { const V = Math.max(MINV * vm, Math.min(MAXV * vm, sc * kOf(s, it.e) * it.f * tier)); return {V, m: metrics(s.paint.spr[it.e], V, s.paint.minTap * vm)}; };
    const free = live.filter(it => !hidden.has(it) && it.z === h.z && poseOf(s, it.e) !== 'fly' && size(it).m.h >= .35 * sc);
    const tgt = Math.random() < s.hideTarget ? free.find(it => it.t) : null;
    const it = tgt || shuffle(free.filter(x => !x.t))[0];
    let hx = h.x;
    if(s.v.seed){ const j = hx + (Math.random()*2 - 1) * 2 * vm; if(G.sup.some(g => g.poly && g.z.includes(h.z) && inPoly(g, j, h.y))) hx = j; }
    let bh = sc * .45;   // buisson seul : un peu moins de la moitié d'un adulte
    if(it){
      const {V, m} = size(it);
      bh = Math.max(.22 * sc, .6 * m.h);
      const c = anchorAt({t: 'g'}, '', m, {x: hx, y: h.y - .1 * bh}, it.mir);
      hidden.set(it, {x: c.x, y: c.y, cx: c.x + it.mir * m.cx, cy: c.y + (m.top + m.bot) / 2, ax: hx, ay: h.y - .1 * bh, V, m, hide: h});
    }
    const ih = bh / (fb[4] - fb[2]), iw = ih * fb[0];
    const w=iw*(fb[3]-fb[1]), bush={cx:hx,cy:h.y-bh/2,V:Math.max(w,bh),m:{w,h:bh}};
    const pair=it ? [hidden.get(it),bush] : [bush];
    if(pair.some(a => a.cy<a.m.h/2 || placed.some(q=>!clearPair(a.cx,a.cy,a.V,a.m,q,false)))){
      if(it) hidden.delete(it);
      return;
    }
    placed.push(...pair);
    fronts.push(`<img class="hide" alt="" src="art/spr/${fname}.webp" style="left:${(hx - iw * ((fb[1] + fb[3]) / 2 - .5)).toFixed(1)}px;` +
      `top:${(h.y - ih * fb[4]).toFixed(1)}px;height:${ih.toFixed(1)}px">`);
  });
  $('#frontwrap').innerHTML = fronts.join('');
  const omitted = new Set();
  for(const it of live){ // cibles avant les leurres ; reprendre le tirage plutôt que superposer
    const obj = {e:it.e, z:it.z, f:it.f, mir:it.mir};
    let pos = hidden.get(it) || placeOn(s,obj,placed);
    if(!pos && it.t && retry<8) return arrangePaint(W,H,retry+1);
    if(!pos && it.t) for(const scale of [.85,.7,.5,.3]){
      pos=placeOn(s,{...obj,f:it.f*scale},placed);
      if(pos) break;
    }
    if(!pos && !it.t){ omitted.add(it); it.el.remove(); continue; }
    // Dernier recours sur un recadrage extrême : la case libre la plus éloignée,
    // jamais toutes les cibles au centre. support-check signale tout recours à cette grille.
    if(!pos){
      const V=MINV*vm, m=metrics(s.paint.spr[it.e],V,s.paint.minTap*vm);
      let best=-Infinity;
      for(let y=H/2%18+V/2;y<H-V/2;y+=18) for(let x=W/2%18+V/2;x<W-V/2;x+=18){
        const d=placed.reduce((v,q)=>Math.min(v,Math.hypot(x-q.cx,y-q.cy)-(V+q.V)/2),Infinity);
        if(d>best){ best=d; pos={x,y,cx:x,cy:y,ax:x,ay:y,V,m}; }
      }
      pos ||= {x:W/2,y:H/2,cx:W/2,cy:H/2,ay:H/2,V,m};
    }
    if(!hidden.has(it)) placed.push(pos);
    it.el.style.left = (pos.x / W * 100) + '%'; it.el.style.top = (pos.y / H * 100) + '%';
    it.el.style.fontSize = pos.m.F.toFixed(1) + 'px';
    it.el.style.setProperty('--k', pos.m.kk.toFixed(3));
    Object.assign(it, {m:pos.m, x: pos.cx / W * 100, y: pos.cy / H * 100, ax: pos.ax, ay: pos.ay, g: pos.g, hide: pos.hide, V: pos.V});
  }
  items=items.filter(it=>!omitted.has(it));
  // du fond vers l'avant : rangés par leur point d'appui (ce qui est devant cache ce qui est derrière)
  live.filter(it=>!omitted.has(it)).sort((a, b) => a.ay - b.ay).forEach(it => scene.insertBefore(it.el, $('#frontwrap')));
  for(let pass = 0; pass < 2; pass++)
    live.filter(it => it.t && !touchable(it.el)).forEach(it => scene.insertBefore(it.el, $('#frontwrap')));
  decoratePaint(s, W, H, placed);
}
/* Fouillis d'un tableau peint : mêmes supports et mêmes règles que les objets (rien de lourd en l'air), une bonne part
   au pied d'un voisin du même support ; ceux de devant (detFront) ne couvrent jamais le centre d'un objet. */
function decoratePaint(s, W, H, placed){
  const vm = vmin(), back = [], dPlaced = [];
  const det = (DETAILS[s.key] || []).filter(e => e[0] !== s.all && s.paint.spr[e[0]]);
  const clear = (x, y) => items.every(it => it.found || Math.hypot(x - it.x / 100 * W, y - it.y / 100 * H) >= Math.max(it.V * .6, s.paint.minTap * vm * .5));
  const nearOf = items.filter(it => !it.found && it.g).map(it => ({g: it.g, ax: it.ax, ay: it.ay, V: it.V}));
  for(let n = 0, fails = 0; n < s.det && fails < 12 && det.length; n++){
    const [e, z] = det[Math.random()*det.length|0];
    if(e === '🪺' && dPlaced.filter(d => d.e === e).length >= 3) continue;   // 3 nids au plus : pas une rangée sur la branche
    const front = Math.random() < s.detFront, loose = LOOSE.has(e), mir = Math.random() < (loose ? .5 : .3) ? -1 : 1;
    const pos = placeOn(s, {e, z, f: front ? .7 + Math.random()*.2 : .85 + Math.random()*.25, mir, det: true,
      near: [...nearOf, ...dPlaced].filter(q => q.g.z.includes(z)), clear: front ? clear : null}, [...placed, ...dPlaced]);
    if(!pos){ fails++; continue; }
    pos.e = e; dPlaced.push(pos);
    const el = document.createElement('span');
    el.className = 'deco' + (front ? ' front' : ''); el.innerHTML = glyph(s, e);
    el.style.left = (pos.x / W * 100) + '%'; el.style.top = (pos.y / H * 100) + '%';
    el.style.fontSize = pos.m.F.toFixed(1) + 'px';
    const rot = +((Math.random()*2-1) * (loose ? 70 : 3)).toFixed(1);
    gsap.set(el, {xPercent: -50, yPercent: -50, rotation: rot, scaleX: mir});
    el._it = {el, rot, mir, e, z, ax: pos.ax, ay: pos.ay, g: pos.g, V: pos.V};
    if(front) scene.insertBefore(el, $('#frontwrap')); else back.push(el);
  }
  const first = scene.querySelector('.item');           // derrière tous les objets, du fond vers l'avant
  back.sort((a, b) => a._it.ay - b._it.ay).forEach(el => scene.insertBefore(el, first || $('#frontwrap')));
}

/* Tableau peint : tourner la tablette (ou passer en plein écran) change l'image et son recadrage, donc la place
   des zones — on replace ce qui reste à trouver, dans la même partie (rien n'est perdu). Aussi pendant la fête :
   sinon le fond de l'autre orientation resterait affiché, et les objets qui dansent hors de leurs appuis. */
let reflow = null;
addEventListener('resize', () => {
  if(!S || !S.paint || $('#game').classList.contains('hidden')) return;
  if(reflow) reflow.kill();
  within(() => { reflow = gsap.delayedCall(.25, () => {
    const R = scene.getBoundingClientRect();
    geom(S, SCENES[cur], S.v, R.width, R.height);
    $('#bgimg').src = paintBg(R.width, R.height);
    arrange(R.width, R.height);
    if(slots.some(x => !x.reserved)) armHints();
  }); });
});

/* Détails du décor (DETAILS, scenes.js) : petits éléments propres au tableau, semés pour mieux cacher les objets.
   Jamais un objet à trouver. Placement vraisemblable :
   - posés droits (± 5°) ; seuls les éléments légers (feuilles, plumes, bulles…) tournent librement ;
   - perspective : dans une zone haute (sol, herbe), plus petits au fond, plus grands devant ;
   - une bonne part s'agglutine au pied d'un objet ou d'un autre détail (touffe au pied du lapin, caillou
     à côté du panier), comme dans un vrai paysage, ce qui cache aussi le bas des objets ;
   - zones propres aux détails (`dzones` du tableau : branches, fond de l'eau…) en plus des zones des objets.
   La plupart sont derrière les objets (une tape les fait gigoter) ; une part (detFront), plus petits, passe
   devant sans jamais couvrir le centre d'un objet, et une tape les traverse (pointer-events: none). */
const LOOSE = new Set(['🍃','🍂','🍁','🪶','🌸','✨','💫','🫧','❄️','🎊','🌟','⭐','💤','🧷','📎','📌','🎀']);
function inZone(zone, x, y){
  return zone.r.some(r => x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3]) &&
    !(zone.avoid && zone.avoid.some(a => x>a[0] && x<a[1] && y>a[2] && y<a[3]));
}
function decorate(s, W, H, minPx){
  const sz = s.size * vmin(), dPlaced = [], back = [], zones = Object.assign({}, s.dzones, s.zones);
  // place réelle d'une zone à l'écran, en objets (une zone fine en portrait n'en tient que quelques-uns) :
  // on la remplit jusqu'à cette place, objets compris (les grandes zones ne sont jamais limitées)
  const room = {};
  for(const [k, z] of Object.entries(zones))
    room[k] = Math.floor(z.r.reduce((a, r) => a + ((r[1]-r[0])/100*W + sz) * ((r[3]-r[2])/100*H + sz), 0) / (sz*sz))
      - items.filter(it => it.z === k).length;
  let det = (DETAILS[s.key] || []).filter(e => zones[e[1]] && e[0] !== s.all);   // jamais un leurre de ce qu'on cherche
  const clear = p => items.every(it => Math.hypot((p.x-it.x)/100*W, (p.y-it.y)/100*H) >= sz * .55);
  for(let k = 0; k < s.det; k++){
    det = det.filter(e => room[e[1]] > 0);
    if(!det.length) break;
    const [e, z] = det[Math.random()*det.length|0], zone = zones[z];
    room[z]--;
    let front = Math.random() < s.detFront, pos = null;
    for(let t = 0; t < 14 && !pos; t++){
      let p;
      // au pied d'un voisin de la même zone (objet ou détail) : à côté, un peu plus bas
      const near = [...items.filter(it => it.z === z), ...dPlaced.filter(d => d.z === z)];
      if(near.length && Math.random() < .5){
        const n = near[Math.random()*near.length|0], side = Math.random() < .5 ? -1 : 1;
        p = {x: n.x + side * (.5 + Math.random()*.35) * sz / W * 100, y: n.y + (.1 + Math.random()*.3) * sz / H * 100};
        if(!inZone(zone, p.x, p.y)) continue;
      } else p = place(zone, W, H, dPlaced, minPx * .45);
      if(!front || clear(p)) pos = p;
    }
    if(!pos){ front = false; pos = place(zone, W, H, dPlaced, minPx * .45); }
    pos.z = z; dPlaced.push(pos);
    // perspective dans une zone haute : 0,7 au fond → 1,15 devant
    const r = zone.r.find(r => pos.x >= r[0] && pos.x <= r[1] && pos.y >= r[2] && pos.y <= r[3]);
    const dp = r && r[3] - r[2] >= 12 ? .7 + .45 * (pos.y - r[2]) / (r[3] - r[2]) : 1;
    const el = document.createElement('span');
    el.className = 'deco' + (front ? ' front' : ''); el.innerHTML = glyph(s, e);
    el.style.left = pos.x + '%'; el.style.top = pos.y + '%';
    el.style.fontSize = (s.size * dp * (front ? .5 + Math.random()*.2 : .6 + Math.random()*.4)).toFixed(2) + 'vmin';
    const loose = LOOSE.has(e);
    const rot = +((Math.random()*2-1) * (loose ? 70 : 5)).toFixed(1), mir = Math.random() < (loose ? .5 : .3) ? -1 : 1;
    gsap.set(el, {xPercent: -50, yPercent: -50, rotation: rot, scaleX: mir});
    el._it = {el, rot, mir};
    if(front) scene.insertBefore(el, $('#frontwrap')); else back.push(el);
  }
  const first = scene.querySelector('.item');           // derrière tous les objets
  back.forEach(el => scene.insertBefore(el, first || $('#frontwrap')));
}

/* Un doigt peut-il toucher cet objet quelque part (grille 5×5) ? Le premier plan des cachettes ne compte
   pas : il laisse passer les tapes (pointer-events: none). */
function touchable(el){
  const r = el.getBoundingClientRect();
  for(const fy of [.5, .3, .7, .15, .85]) for(const fx of [.5, .3, .7, .15, .85]){
    const hit = document.elementFromPoint(r.left + r.width*fx, r.top + r.height*fy);
    if(hit && hit.closest('.item') === el) return true;
  }
  return false;
}

function updateCurrent(){
  slots.forEach(x => x.el.classList.remove('current'));
  const f = slots.find(x => !x.reserved); if(f) f.el.classList.add('current');
}

// Une seule réponse par tape, indépendante de l'ordre des calques.
function pickPaint(X,Y){
  const r=scene.getBoundingClientRect(), pad=Math.max(10,Math.min(18,2*vmin()));
  let best=null, dist=Infinity, center=Infinity;
  for(const it of items){
    if(it.found) continue;
    const x=Math.abs(X-r.left-it.x*r.width/100), y=Math.abs(Y-r.top-it.y*r.height/100);
    const d=Math.hypot(Math.max(0,x-it.m.w/2),Math.max(0,y-it.m.h/2)), c=Math.hypot(x,y);
    if(d>pad && c>Math.max(22,S.paint.minTap*vmin()*.65)) continue;
    if(d<dist || (d===dist && c<center)){ best=it; dist=d; center=c; }
  }
  return best;
}
scene.addEventListener('pointerdown', ev => {
  audio();
  const deco = ev.target.closest('.deco');
  const direct = ev.target.closest('.item');
  const el = (S?.paint && pickPaint(ev.clientX,ev.clientY)?.el) || direct;
  if(!el && deco && !done){ wiggle(deco._it); return; }
  if(!el || done) return;
  const it = el._it, s = S;
  if(it.t && !it.found){
    it.found = true;
    const sl = s.all ? slots.find(x => !x.reserved) : slots[it.k];
    sl.reserved = true; updateCurrent();
    sfx.found(); flyTo(el, sl);
    if(slots.every(x => x.reserved)) clearHints(); else armHints();
  } else if(!it.t){
    wiggle(it);
    sfx.boop();
  }
});
document.addEventListener('contextmenu', e => e.preventDefault());

/* Mauvais objet : il gigote et revient à sa pose, jamais d'échec. */
function wiggle(it){
  const r = it.rot, m = it.mir, up = -1.5 * vmin();
  within(() => gsap.to(it.el, {overwrite: true, ease: 'sine.inOut', keyframes: [
    {rotation: r - 20, scaleX: m * 1.1, scaleY: 1.1, duration: .08},
    {rotation: r + 16, scaleX: m * 1.15, scaleY: 1.15, y: up, duration: .11},
    {rotation: r - 10, scaleX: m, scaleY: 1, y: 0, duration: .11},
    {rotation: r + 6, duration: .11},
    {rotation: r, duration: .14},
  ]}));
}

/* L'objet trouvé quitte le décor, bondit, puis file en arc jusqu'à sa case, qui se coche. */
function flyTo(el, sl){
  const r = el.getBoundingClientRect(), t = sl.el.getBoundingClientRect();
  const f = document.createElement('span');
  f.className = 'flyer'; f.innerHTML = el.innerHTML;   // emoji ou autocollant peint
  f.style.fontSize = getComputedStyle(el).fontSize;
  f.style.setProperty('--k', el.style.getPropertyValue('--k') || 1);   // autocollant à l'échelle : il part à sa taille vue
  f.style.left = r.left + 'px'; f.style.top = r.top + 'px';
  $('#fly').appendChild(f); el.remove();
  const dx = (t.left + t.width/2) - (r.left + r.width/2), dy = (t.top + t.height/2) - (r.top + r.height/2);
  const sc = Math.min(1, (t.height*.7) / r.height), lift = 3 * vmin();
  within(() => gsap.timeline({onComplete(){
      f.remove();
      sl.done = true; sl.el.classList.add('done'); sfx.check();
      if(slots.every(x => x.done) && !done) win();
    }})
    .to(f, {y: -lift, scale: 1.6, duration: .19, ease: 'power2.out'})
    .to(f, {scale: sc, opacity: .85, duration: .56, ease: 'power1.in',
      motionPath: {path: [{x: dx * .5, y: Math.min(0, dy * .3) - 2 * lift}, {x: dx, y: dy}], curviness: 1.1}}));
}

/* ---------- Aide : seulement sur le bouton 👆 (kit, à la place de ▶️ dans la barre) ----------
   L'aide ne vient jamais seule (Alban, 06/12/2026) : AIDE_S s sans rien trouver → seul le bouton bouge.
   Une tape dessus → un voile serré pulse près de l'objet à chercher, jusqu'à ce qu'il soit trouvé. */
const AIDE_S = 10;
const aide = window.TheaKit && TheaKit.help ? TheaKit.help({into: $('#act'), idle: AIDE_S, onAsk: () => hint()}) : {arm(){}, stop(){}};
let pulse = null;
function hideHalo(){
  if(pulse){ pulse.kill(); pulse = null; }
  within(() => gsap.to(halo, {width: 0, height: 0, opacity: 0, scale: 1, duration: 1.4, overwrite: 'auto'}));
}
function clearHints(){ aide.stop(); hideHalo(); }
function armHints(){ hideHalo(); aide.arm(); }
function hint(){
  if(done) return;
  const s = S, idx = slots.findIndex(x => !x.reserved);
  if(idx < 0) return;
  const it = s.all ? items.find(i => i.t && !i.found) : items.find(i => i.t && i.k === idx && !i.found);
  if(!it) return;
  const L = {size: 26, op: .5, j: 3, beat: 1};
  const px = L.size * vmin();
  within(() => {
    gsap.to(halo, {left: (it.x + Math.random()*2*L.j - L.j) + '%', top: (it.y + Math.random()*2*L.j - L.j) + '%',
      width: px, height: px, opacity: L.op, duration: 1.4, ease: 'power1.inOut', overwrite: 'auto'});
    if(pulse) pulse.kill();
    pulse = gsap.fromTo(halo, {scale: 1}, {scale: 1.08, duration: L.beat, repeat: -1, yoyo: true, ease: 'sine.inOut'});
  });
  // le voile seul ne se voyait pas assez (Alban, 07/12/2026) : projecteur sur l'objet + main qui le tape
  if(window.TheaKit && TheaKit.show) TheaKit.show({on: [it.el], tap: it.el, pad: 2});
}

/* ---------- Victoire ---------- */
function win(){
  done = true; clearHints();
  const k = SCENES[cur].key;
  stars[k] = (stars[k]||0) + 1;
  try{ localStorage.setItem(KEY, JSON.stringify(stars)); }catch(e){}
  within(() => gsap.timeline()
    .call(() => { sfx.win(); dance(); party(); }, null, .3)
    .call(() => nextBtn.classList.remove('hidden'), null, 1.6));
}
/* Les objets restés dans le décor dansent (balancier qui saute), en décalé. */
function dance(){
  const up = -3 * vmin();
  items.forEach((it, k) => {
    if(!it.el.isConnected) return;
    gsap.fromTo(it.el, {y: 0, rotation: it.rot - 12, scaleX: it.mir * 1.1, scaleY: 1.1},
      {y: up, rotation: it.rot + 12, scaleX: it.mir * 1.2, scaleY: 1.2, duration: .55, delay: (k % 5) * .1,
       repeat: -1, yoyo: true, ease: 'sine.inOut', overwrite: true});
  });
}
/* Fête : pluie d'étoiles et de ballons (canvas-confetti, formes emoji). */
let partyShapes = null;
function party(){
  const scalar = Math.max(3, vmin() * .55);   // ≈ 7 vmin, la taille des anciens confettis emoji
  partyShapes = partyShapes || ['⭐','🎉','✨','🌟','🎈','💛'].map(text => confetti.shapeFromText({text, scalar}));
  const burst = o => confetti(Object.assign({shapes: partyShapes, scalar, particleCount: 18, startVelocity: 48,
    gravity: .8, ticks: 260, flat: true, disableForReducedMotion: true}, o));
  burst({angle: 60, spread: 70, origin: {x: 0, y: .75}});
  burst({angle: 120, spread: 70, origin: {x: 1, y: .75}});
  within(() => gsap.delayedCall(.35, () => burst({angle: 90, spread: 120, particleCount: 24, origin: {x: .5, y: .9}})));
}

nextBtn.onclick = () => { audio(); play((cur + 1) % SCENES.length); };
$('#home').onclick = menu;
menu();
{ const m = location.hash.match(/s=(\d+)/); if(m && SCENES[+m[1]]) play(+m[1]); }  // lien direct : #s=3
