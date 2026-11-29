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
    SEED_OFS = v.seed || 0;
    const d = s.decor(v.pal ? PAL[v.pal] : s.pal);
    SEED_OFS = 0;
    ART[k] = {src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.bg), anim: d.anim};
  }
  return ART[k];
}
const cfg = s => Object.assign({}, LEVELS[s.lvl], s);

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
function setup(s, v){
  const c = cfg(s), F = x => v.flip ? 100 - x : x;
  c.zones = {};
  for(const [k, z] of Object.entries(s.zones)){
    const fr = r => v.flip ? [100 - r[1], 100 - r[0], r[2], r[3]] : r;
    c.zones[k] = {r: z.r.map(fr), avoid: z.avoid && z.avoid.map(fr)};
  }
  c.dzones = {};   // zones propres aux détails du décor (branches, fond de l'eau…), en miroir aussi
  for(const [k, z] of Object.entries(s.dzones || DZONES[s.key] || {}))
    c.dzones[k] = {r: z.r.map(r => v.flip ? [100 - r[1], 100 - r[0], r[2], r[3]] : r)};
  c.hides = (s.hides || []).map(h => [Math.min(94, Math.max(6, F(h[0]) + (v.seed ? Math.random()*8 - 4 : 0))), h[1], h[2], h[3]]);
  c.pal = v.pal ? PAL[v.pal] : s.pal;
  c.d = s.d || (LEVELS[s.lvl].d + v.tier * 3);
  c.size = (s.size || LEVELS[s.lvl].size) * (1 - v.tier * .05);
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

function full(){
  const d = document.documentElement;
  try{ const p = (d.requestFullscreen||d.webkitRequestFullscreen||function(){}).call(d); if(p&&p.catch) p.catch(()=>{}); }catch(e){}
}

/* ---------- Menu ---------- */
function menu(){
  enter(); done = true;
  if(window.TheaKit){ TheaKit.dock($('#mtools')); TheaKit.buildIn($('#mhead')); } // numéro de build dans la case libre de l'en-tête
  $('#game').classList.add('hidden'); $('#menu').classList.remove('hidden');
  const c = $('#cards'); c.innerHTML = '';
  // 🎲 : un tableau au hasard, dans une variante au hasard
  const dice = document.createElement('button'); dice.className = 'card dice';
  dice.innerHTML = '<span class="ic">🎲</span>';
  dice.onclick = () => { audio(); full(); play(Math.random()*SCENES.length|0); };
  c.appendChild(dice);
  SCENES.forEach((s,i) => {
    const b = document.createElement('button'); b.className = 'card';
    const all = stars[s.key]||0, n = Math.min(all, 3);
    const st = '⭐'.repeat(n) + '<span class="off">' + '⭐'.repeat(3-n) + '</span>';
    const lvl = [1,2,3].map(k => `<i class="${k<=s.lvl?'':'o'}"></i>`).join('');
    const crown = all >= 6 ? '<span class="crown">👑</span>' : '';
    b.innerHTML = `<img alt=""><span class="ic">${s.icon}</span><span class="lvl">${lvl}</span>${crown}<span class="st">${st}</span>`;
    b.onclick = () => { audio(); full(); play(i); };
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
  const s = S = setup(SCENES[i], v);
  $('#menu').classList.add('hidden'); $('#game').classList.remove('hidden');
  if(window.TheaKit){ TheaKit.dock($('#tools')); TheaKit.buildIn(null); } // en bas à droite = dans la barre, hors du tableau
  nextBtn.classList.add('hidden');
  const a = art(i, v);
  $('#bgimg').src = a.src;
  $('#animwrap').innerHTML = a.anim;
  $('#bgimg').classList.toggle('flip', v.flip); $('#animwrap').classList.toggle('flip', v.flip);
  $('#frontwrap').innerHTML = s.hides.length ? front(s.hides, s.pal) : '';
  scene.querySelectorAll('.item, .deco').forEach(e => e.remove());
  targetsEl.innerHTML = '';

  let targets, rest;
  if(s.all){ targets = Array(s.count).fill([s.all, s.allZone]); rest = shuffle(s.pool.filter(e => e[0] !== s.all)); }
  else { const p = shuffle(s.pool.slice()); targets = p.slice(0, s.n); rest = p.slice(s.n); }
  const list = targets.map((e,k) => ({e:e[0], z:e[1], t:true, k}));
  for(let k=0; k<s.d; k++){ const e = rest[k % rest.length]; list.push({e:e[0], z:e[1], t:false}); }

  const R = scene.getBoundingClientRect(), W = R.width, H = R.height;
  const minPx = s.size/100 * Math.min(innerWidth, innerHeight) * 1.0;
  const placed = [];
  items = [];
  /* Cachettes : un objet dépasse à moitié de derrière un buisson, un rocher, un panier… */
  const hidden = new Map();
  shuffle((s.hides||[]).slice()).forEach(h => {
    const free = list.filter(it => !hidden.has(it) && it.z === h[3]);
    const tgt = Math.random() < s.hideTarget ? free.find(it => it.t) : null;
    const it = tgt || shuffle(free.filter(x => !x.t))[0];
    if(it) hidden.set(it, {x:h[0] + (Math.random()*4-2), y:h[1] - 4});
  });
  hidden.forEach(p => placed.push(p));
  list.forEach(it => {   // les cibles d'abord : elles ont les meilleures places
    const pos = hidden.get(it) || place(s.zones[it.z], W, H, placed, minPx);
    if(!hidden.has(it)) placed.push(pos);
    const el = document.createElement('span');
    el.className = 'item'; el.textContent = it.e;
    el.style.left = pos.x + '%'; el.style.top = pos.y + '%';
    const easy = it.t && s.lvl < 2;
    el.style.fontSize = (easy || hidden.has(it) ? s.size : s.size * (.8 + Math.random()*.35)) + 'vmin';
    const rot = easy ? 0 : +((Math.random()*2-1) * 14).toFixed(1);
    const mir = Math.random() < (it.t ? (s.lvl >= 2 ? .3 : 0) : .4) ? -1 : 1;
    // pose de repos : centré sur son point, penché, parfois en miroir (le gigotement y revient)
    gsap.set(el, {xPercent: -50, yPercent: -50, rotation: rot, scaleX: mir});
    Object.assign(it, {el, x:pos.x, y:pos.y, found:false, rot, mir});
    el._it = it;
    items.push(it);
  });
  shuffle(items.slice()).forEach(it => scene.insertBefore(it.el, $('#frontwrap')));
  // un objet à trouver n'est jamais entièrement recouvert par un autre (petit écran, palier max) : il passe devant
  for(let pass = 0; pass < 2; pass++)
    items.filter(it => it.t && !touchable(it.el)).forEach(it => scene.insertBefore(it.el, $('#frontwrap')));
  decorate(s, W, H, minPx);

  slots = targets.map(e => {
    const d = document.createElement('div'); d.className = 'slot'; d.innerHTML = `<span class="e">${e[0]}</span>`;
    targetsEl.appendChild(d); return {el:d, done:false, reserved:false};
  });
  updateCurrent(); armHints();
}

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
  let det = (DETAILS[s.key] || []).filter(e => zones[e[1]]);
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
    const depth = r && r[3] - r[2] >= 12 ? .7 + .45 * (pos.y - r[2]) / (r[3] - r[2]) : 1;
    const el = document.createElement('span');
    el.className = 'deco' + (front ? ' front' : ''); el.textContent = e;
    el.style.left = pos.x + '%'; el.style.top = pos.y + '%';
    el.style.fontSize = (s.size * depth * (front ? .5 + Math.random()*.2 : .6 + Math.random()*.4)).toFixed(2) + 'vmin';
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

scene.addEventListener('pointerdown', ev => {
  audio();
  const deco = ev.target.closest('.deco');
  if(deco && !done){ wiggle(deco._it); return; }   // un détail du décor gigote aussi, sans son
  const el = ev.target.closest('.item');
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
  f.className = 'flyer'; f.textContent = el.textContent;
  f.style.fontSize = getComputedStyle(el).fontSize;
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

/* ---------- Indice visuel (discret et tardif) ----------
   18 s sans trouver : un voile large autour de l'objet à chercher ; 32 s : il se resserre. */
let hints = null, pulse = null;
function clearHints(){
  if(hints){ hints.kill(); hints = null; }
  if(pulse){ pulse.kill(); pulse = null; }
  within(() => gsap.to(halo, {width: 0, height: 0, opacity: 0, scale: 1, duration: 1.4, overwrite: 'auto'}));
}
function armHints(){
  clearHints();
  within(() => { hints = gsap.timeline().call(hint, [1], 18).call(hint, [2], 32); });
}
function hint(level){
  if(done) return;
  const s = S, idx = slots.findIndex(x => !x.reserved);
  if(idx < 0) return;
  const it = s.all ? items.find(i => i.t && !i.found) : items.find(i => i.t && i.k === idx && !i.found);
  if(!it) return;
  const L = level === 1 ? {size: 50, op: .35, j: 10, beat: 1.3} : {size: 26, op: .5, j: 3, beat: 1};
  const px = L.size * vmin();
  within(() => {
    gsap.to(halo, {left: (it.x + Math.random()*2*L.j - L.j) + '%', top: (it.y + Math.random()*2*L.j - L.j) + '%',
      width: px, height: px, opacity: L.op, duration: 1.4, ease: 'power1.inOut', overwrite: 'auto'});
    if(pulse) pulse.kill();
    pulse = gsap.fromTo(halo, {scale: 1}, {scale: 1.08, duration: L.beat, repeat: -1, yoyo: true, ease: 'sine.inOut'});
  });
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
