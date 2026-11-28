/* =====================================================================
   DÉCORS — dessinés en SVG (viewBox 1600×1000, étirés à l'écran).
   Rendu « illustration réaliste » : dégradés de volume, ombres portées
   floues, perspective atmosphérique (lointains pâles), lumière.
   Chaque décor renvoie { bg, anim } : `anim` = calque animé séparé
   (nuages, bulles, flocons…) pour ne pas redessiner le décor à chaque image.
   ===================================================================== */

/* SEED_OFS : variante du tirage (herbes, nuages, fleurs, étoiles…) — 0 = décor d'origine. */
let SEED_OFS = 0;
function rng(seed){ if(SEED_OFS) seed = (seed + SEED_OFS * 1013) % 2147483646 + 1; return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

let DEFS = [], GID = 0;
const lg = (stops, x2 = 0, y2 = 1) => {
  const id = 'g' + (++GID);
  DEFS.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c,i) => `<stop offset="${(i/(stops.length-1)).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
};
const rg = (c1, c2, cx = .35, cy = .3, r = .75) => {
  const id = 'g' + (++GID);
  DEFS.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`);
  return `url(#${id})`;
};
const SHARED = `<filter id="sh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="sf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="18"/></filter>
<radialGradient id="cl" cx=".45" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f2f5f9"/><stop offset="1" stop-color="#cfd9e4"/></radialGradient>
<radialGradient id="vg" cx=".5" cy=".42" r=".8"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>`;
const wrap = (defs, body, cls) => `<svg class="${cls}" viewBox="0 0 1600 1000" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${body}</svg>`;
function build(f){
  DEFS = []; GID = 0;
  const o = f();
  const defs = SHARED + DEFS.join('');
  return {
    bg: wrap(defs, o.bg + `<rect width="1600" height="1000" fill="url(#vg)"/>`, 'bg'),
    anim: o.anim ? wrap(defs, o.anim, 'bg anim') : '',
  };
}

/* ---------- Palettes d'ambiance ---------- */
const PAL = {
  day:    {sky:['#3f8fd8','#86c3ef','#dceffb'], far:['#a9c8b4','#c3d8c6'], mid:['#86bb66','#5f9a45'], near:['#72b252','#4b8a33'], leaf:['#2b5f25','#4a8f38','#9fd472'], sun:'day'},
  sunset: {sky:['#2e356f','#c9687a','#ffc98a'], far:['#8c7896','#b394a3'], mid:['#6f8a50','#4f6c38'], near:['#5f8640','#3b6228'], leaf:['#25461f','#41702f','#a9b85a'], sun:'sunset', tint:['#ff7b2e',.16]},
  night:  {sky:['#030816','#0e1c4a','#25386e'], far:['#24324a','#2f3f58'], mid:['#203a28','#17301f'], near:['#1e3a25','#132a1a'], leaf:['#0d2216','#1b3c25','#3d6b44'], sun:'moon', stars:true, tint:['#0a1440',.3]},
  autumn: {sky:['#5a9bd6','#a5cdec','#f1ead8'], far:['#c2b49a','#d6ccb4'], mid:['#b3a95a','#8f8a3f'], near:['#a7a253','#7c7a35'], leaf:['#7a2d0f','#cc5a1c','#f6b443'], sun:'day'},
  snow:   {sky:['#8eabcc','#c3d4e8','#eef3f9'], far:['#d7e1ec','#eef3f8'], mid:['#eef3f8','#d3deea'], near:['#fbfdff','#d8e3ee'], leaf:['#18402f','#2b6149','#5e977a'], sun:'pale', snow:true},
};

/* ---------- Briques de dessin ---------- */
const shadow = (x,y,rx,ry,o=.32,c='#16210f') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}" filter="url(#sh)"/>`;
function ridge(r, y, amp, step = 160){
  let d = `M0 ${y}`, px = 0, py = y;
  for(let x = step; x <= 1600 + step; x += step){
    const ny = y + (r()*2-1)*amp;
    d += ` Q${px + step/2} ${py} ${(px+x)/2} ${(py+ny)/2}`; px = x; py = ny;
  }
  return d + ' L1600 1000 L0 1000Z';
}
const cloud = (x,y,s=1) => `<g class="drift" style="animation-delay:-${((x*7)%16).toFixed(1)}s"><g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="10" cy="28" rx="135" ry="22" fill="#b9c6d3" opacity=".35" filter="url(#sf)"/>
  <ellipse rx="80" ry="38" fill="url(#cl)"/><ellipse cx="55" cy="-22" rx="58" ry="42" fill="url(#cl)"/><ellipse cx="-48" cy="-12" rx="46" ry="32" fill="url(#cl)"/><ellipse cx="100" cy="6" rx="50" ry="28" fill="url(#cl)"/></g></g>`;
function sky(p, r){
  let s = `<rect width="1600" height="1000" fill="${lg(p.sky)}"/>`;
  if(p.stars) for(let i=0;i<160;i++) s += `<circle ${r()>.6?`class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s"`:''} cx="${(r()*1600).toFixed(0)}" cy="${(r()*480).toFixed(0)}" r="${(.8+r()*2.2).toFixed(1)}" fill="${r()>.85?'#ffe9a0':'#fff'}" opacity="${(.5+r()*.5).toFixed(2)}"/>`;
  if(p.sun === 'day')    s += `<circle cx="1420" cy="130" r="150" fill="#fffbe0" opacity=".55" filter="url(#glow)"/><circle cx="1420" cy="130" r="58" fill="${rg('#fffef2','#ffe27a',.45,.45,.6)}"/>`;
  if(p.sun === 'sunset') s += `<circle cx="1180" cy="420" r="260" fill="#ffb36b" opacity=".55" filter="url(#glow)"/><circle cx="1180" cy="420" r="95" fill="${rg('#fff2c2','#ff8a3a',.5,.4,.6)}"/>`;
  if(p.sun === 'moon')   s += `<circle cx="1360" cy="140" r="120" fill="#cfd8ff" opacity=".25" filter="url(#glow)"/><circle cx="1360" cy="140" r="56" fill="${rg('#fffbe9','#d9d3b8',.4,.35,.7)}"/><circle cx="1340" cy="125" r="10" fill="#c8c2a6" opacity=".6"/><circle cx="1378" cy="158" r="14" fill="#c8c2a6" opacity=".5"/>`;
  if(p.sun === 'pale')   s += `<circle cx="1260" cy="150" r="140" fill="#fff" opacity=".5" filter="url(#glow)"/><circle cx="1260" cy="150" r="48" fill="#fffdf3" opacity=".9"/>`;
  return s;
}
function landscape(p, r, hz = 520){
  let s = sky(p, r);
  s += `<path d="${ridge(r, hz-130, 45)}" fill="${lg(p.far)}"/>`;
  s += `<rect y="${hz-190}" width="1600" height="200" fill="${lg(['rgba(255,255,255,0)', p.stars?'rgba(120,140,200,.12)':'rgba(255,255,255,.28)'])}"/>`;
  s += `<path d="${ridge(r, hz-60, 28)}" fill="${lg(p.mid)}"/>`;
  s += `<path d="${ridge(r, hz, 14, 220)}" fill="${lg(p.near)}"/>`;
  return s;
}
function grass(r, n, y0, y1, cols){
  let s = '';
  for(let i=0;i<n;i++){
    const y = y0 + r()*(y1-y0), k = .5 + (y-y0)/(y1-y0)*.9, x = r()*1600, c = cols[(r()*cols.length)|0];
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${4*k} ${-22*k} ${9*k} 0 q${4*k} ${-30*k} ${9*k} 0 q${4*k} ${-20*k} ${9*k} 0" fill="none" stroke="${c}" stroke-width="${(3.5*k).toFixed(1)}" stroke-linecap="round"/>`;
  }
  return s;
}
const grassCols = p => [p.leaf[0], p.leaf[1], p.near[1]];
function tint(p){
  return p.tint ? `<rect width="1600" height="1000" fill="${p.tint[0]}" opacity="${p.tint[1]}" style="mix-blend-mode:multiply"/>` : '';
}
function clouds(p, r, n = 4, y0 = 70, y1 = 260){
  if(p.stars) return '';
  let s = '';
  for(let i=0;i<n;i++) s += cloud(80 + i*(1450/n) + r()*120, y0 + r()*(y1-y0), .55 + r()*.5);
  return s;
}
function flakes(r, n = 70){
  let s = '';
  for(let i=0;i<n;i++) s += `<circle class="flake" style="animation-delay:-${(r()*9).toFixed(2)}s;animation-duration:${(7+r()*5).toFixed(1)}s" cx="${(r()*1600).toFixed(0)}" cy="${(-r()*1000).toFixed(0)}" r="${(2+r()*4).toFixed(1)}" fill="#fff" opacity="${(.6+r()*.4).toFixed(2)}"/>`;
  return s;
}
function treeR(x, y, s = 1, leaf = PAL.day.leaf, opt = {}){
  const fill = rg(leaf[2], leaf[0], .32, .28, .8);
  const blobs = [[0,-95,95],[-62,-60,70],[58,-55,75],[0,-138,70],[-48,-122,56],[52,-118,58],[-88,-92,50],[90,-88,48],[-30,-40,55],[35,-35,52]];
  let c = blobs.map(([bx,by,br]) => `<circle cx="${bx}" cy="${by}" r="${br}" fill="${fill}"/>`).join('');
  if(opt.snow) c += `<path d="M-90 -150 Q0 -215 95 -150 Q40 -170 0 -165 Q-40 -170 -90 -150Z" fill="#fbfdff"/>`;
  return shadow(x, y + 120*s, 130*s, 24*s, .35) + `<g transform="translate(${x} ${y}) scale(${s})">
   <path d="M-24 120 Q-14 40 -11 -40 L11 -40 Q14 40 24 120Z" fill="${lg(['#7a5230','#5a3a1e','#3c2412'],1,0)}"/>
   <path d="M-6 0 L-46 -46 M6 -10 L44 -52" stroke="#4e321a" stroke-width="12" stroke-linecap="round"/>${c}</g>`;
}
function pineR(x, y, s = 1, cols = ['#1f5a33','#3d8a52'], snow = false){
  const tiers = [[95,15,-105],[78,-45,-165],[60,-105,-225]];
  let t = '';
  for(const [w,b,top] of tiers){
    t += `<polygon points="${-w},${b} 0,${top} 0,${b}" fill="${cols[1]}"/><polygon points="0,${top} ${w},${b} 0,${b}" fill="${cols[0]}"/>`;
    if(snow) t += `<polygon points="0,${top} ${-w*.42},${top+(b-top)*.45} ${-w*.15},${top+(b-top)*.38} 0,${top+(b-top)*.5} ${w*.2},${top+(b-top)*.4} ${w*.42},${top+(b-top)*.45}" fill="#f7fbff"/>`;
  }
  return shadow(x, y + 70*s, 90*s, 16*s, .3) + `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-13" y="0" width="26" height="70" fill="${lg(['#6d4c41','#3e2a22'],1,0)}"/>${t}</g>`;
}
function bushR(x, y, s = 1, leaf = PAL.day.leaf){
  const f = rg(leaf[2], leaf[0], .35, .25, .8);
  return shadow(x, y + 40*s, 110*s, 18*s, .3) + `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-55" cy="12" rx="60" ry="42" fill="${f}"/><ellipse cx="55" cy="14" rx="62" ry="42" fill="${f}"/><ellipse cx="0" cy="-12" rx="70" ry="50" fill="${f}"/></g>`;
}
function rockR(x, y, s = 1, c = ['#c4cbd2','#6b747d']){
  return shadow(x, y + 28*s, 100*s, 14*s, .35) + `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-95 30 Q-90 -30 -30 -48 Q30 -60 75 -25 Q105 5 95 30Z" fill="${rg(c[0], c[1], .35, .25, .9)}"/></g>`;
}
function flowerR(x, y, c, s = 1){
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V40" stroke="#3f7f36" stroke-width="4"/><g fill="${c}"><circle cy="-10" r="9"/><circle cx="10" cy="-2" r="9"/><circle cx="6" cy="9" r="9"/><circle cx="-6" cy="9" r="9"/><circle cx="-10" cy="-2" r="9"/></g><circle r="6" fill="#f6c343"/></g>`;
}
function fenceR(x0, x1, y, h = 90, wood = ['#e9d6b0','#b89668']){
  const f = lg(wood);
  let s = `<rect x="${x0}" y="${y+16}" width="${x1-x0}" height="14" fill="${f}"/><rect x="${x0}" y="${y+h-32}" width="${x1-x0}" height="14" fill="${f}"/>`;
  for(let x = x0 + 10; x < x1; x += 70) s += `<rect x="${x}" y="${y}" width="22" height="${h}" rx="3" fill="${f}"/><rect x="${x+16}" y="${y}" width="6" height="${h}" fill="#000" opacity=".12"/>`;
  return shadow((x0+x1)/2, y + h + 4, (x1-x0)/2, 10, .25) + s;
}
function windowR(x, y, w, h, p = PAL.day, light = true){
  const frame = lg(['#ffffff','#d9dde2']);
  let s = `<rect x="${x-14}" y="${y-14}" width="${w+28}" height="${h+28}" rx="8" fill="${frame}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${lg(p.sky)}"/>`;
  s += `<path d="M${x} ${y+h*.75} Q${x+w*.3} ${y+h*.55} ${x+w*.6} ${y+h*.7} T${x+w} ${y+h*.62} V${y+h} H${x}Z" fill="${lg(p.mid)}"/>`;
  s += `<polygon points="${x+w*.1},${y} ${x+w*.35},${y} ${x+w*.05},${y+h} ${x-w*.2+w*.1},${y+h}" fill="#fff" opacity=".18"/>`;
  s += `<path d="M${x+w/2} ${y} V${y+h} M${x} ${y+h/2} H${x+w}" stroke="${frame}" stroke-width="12"/>`;
  s += `<rect x="${x-26}" y="${y+h+12}" width="${w+52}" height="16" rx="4" fill="${lg(['#fafafa','#cfd4da'])}"/>`;
  if(light) s += `<polygon points="${x},${y+h+30} ${x+w},${y+h+30} ${x+w+260},1000 ${x+120},1000" fill="#fff8dc" opacity=".09"/>`;
  return s;
}
function shelfR(x, y, w){
  return shadow(x + w/2, y + 34, w/2, 10, .28) + `<rect x="${x}" y="${y}" width="${w}" height="20" rx="3" fill="${lg(['#c08a55','#8a5a30'])}"/><path d="M${x+30} ${y+20} v26 l22 -26z M${x+w-52} ${y+20} v26 l22 -26z" fill="#6e4524"/>`;
}
/* Pièce intérieure : mur, plinthe, sol en perspective (lames ou carrelage). */
function room(wall, floor, opt = {}){
  const H = 620;
  let s = `<rect width="1600" height="${H+10}" fill="${lg(wall)}"/><rect y="${H}" width="1600" height="${1000-H}" fill="${lg(floor)}"/>`;
  const X = (xb, y) => 800 + (xb - 800) * (.42 + .58 * (y - H) / (1000 - H));
  if(opt.planks){
    for(let i=-12;i<=28;i++){ const xb = i*100; s += `<path d="M${X(xb,H).toFixed(0)} ${H} L${xb} 1000" stroke="rgba(60,30,10,.16)" stroke-width="3"/>`; }
    for(const y of [655,700,760,840,930]) s += `<path d="M0 ${y} H1600" stroke="rgba(60,30,10,.07)" stroke-width="2"/>`;
  }
  if(opt.tiles){
    const rows = [H,650,690,740,805,890,1000];
    for(let j=0;j<rows.length-1;j++) for(let i=-12;i<28;i++){
      if((i+j)%2) continue;
      const y0 = rows[j], y1 = rows[j+1], a = i*100, b = a+100;
      s += `<polygon points="${X(a,y0).toFixed(0)},${y0} ${X(b,y0).toFixed(0)},${y0} ${X(b,y1).toFixed(0)},${y1} ${X(a,y1).toFixed(0)},${y1}" fill="${opt.tiles}" opacity=".55"/>`;
    }
  }
  s += `<rect y="${H}" width="1600" height="380" fill="${lg(['rgba(0,0,0,.18)','rgba(0,0,0,0)'])}"/>`;
  s += `<rect y="${H-14}" width="1600" height="24" fill="${lg(['#ffffff','#d6cfc4'])}"/>`;
  return s;
}

/* =====================================================================
   LES DÉCORS
   ===================================================================== */
const DECOR = {
  ferme: (p = PAL.day) => build(() => { const r = rng(7);
    let s = landscape(p, r);
    s += treeR(1060, 430, .5, p.leaf) + treeR(1170, 420, .42, p.leaf) + treeR(80, 430, .5, p.leaf);
    s += shadow(330, 640, 220, 26) + `<g transform="translate(170 300)">
      <rect y="120" width="320" height="210" fill="${lg(['#c9442f','#a7321f','#82251a'],1,0)}"/>
      ${[30,70,110,210,250,290].map(x => `<path d="M${x} 125 V330" stroke="#000" opacity=".12" stroke-width="3"/>`).join('')}
      <polygon points="-25,128 160,15 345,128" fill="${lg(['#5a1a12','#7d261a'])}"/><polygon points="-25,128 160,15 160,40 0,128" fill="#fff" opacity=".08"/>
      <rect x="115" y="200" width="90" height="130" fill="${lg(['#f4efe6','#cfc6b6'])}"/><path d="M115 200 L205 330 M205 200 L115 330" stroke="#a83325" stroke-width="10"/>
      <rect x="135" y="140" width="50" height="40" fill="${p.stars ? '#ffd56b' : '#3b2a20'}" stroke="#f4efe6" stroke-width="6"/></g>`;
    s += shadow(570, 630, 70, 14) + `<rect x="520" y="370" width="90" height="260" fill="${lg(['#d5dde2','#9aa6ae','#7d8a93'],1,0)}"/><ellipse cx="565" cy="370" rx="45" ry="22" fill="${lg(['#b7c2c9','#8996a0'])}"/>${[430,490,550].map(y => `<path d="M520 ${y} H610" stroke="#6f7c85" stroke-width="4"/>`).join('')}`;
    s += fenceR(650, 1600, 560);
    s += `<path d="M760 1000 Q800 820 680 650" stroke="${lg(['#c9ad7d','#e3c896'])}" stroke-width="85" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="1270" cy="795" rx="172" ry="76" fill="#3d5a2b" opacity=".5"/><ellipse cx="1270" cy="790" rx="165" ry="70" fill="${lg(['#7cc6e6','#2f84b3'])}"/><ellipse cx="1220" cy="770" rx="80" ry="16" fill="#fff" opacity=".35"/>`;
    s += shadow(1480, 700, 100, 16) + `<g><ellipse cx="1480" cy="650" rx="88" ry="62" fill="${rg('#f7dc7a','#c99a2e',.4,.3,.8)}"/>${[0,1,2,3].map(i => `<path d="M${1405+i*10} ${625+i*14} q75 -18 150 0" stroke="#b5872a" stroke-width="3" fill="none"/>`).join('')}</g>`;
    s += grass(r, 170, 560, 995, grassCols(p)) + tint(p);
    return {bg: s, anim: clouds(p, r)};
  }),

  jardin: (p = PAL.day) => build(() => { const r = rng(11);
    let s = landscape(p, r, 500);
    for(let x = -40; x < 1700; x += 110) s += bushR(x, 470, .9, p.leaf);
    s += shadow(800, 540, 820, 10, .2) + `<rect x="0" y="472" width="1600" height="12" fill="${lg(['#ffffff','#d5d9dd'])}"/>`;
    for(let x = 0; x < 1600; x += 55) s += `<polygon points="${x},530 ${x},450 ${x+15},432 ${x+30},450 ${x+30},530" fill="${lg(['#ffffff','#dde2e6'],1,0)}"/>`;
    s += treeR(1330, 330, 1.1, p.leaf);
    const cs = ['#ff5d7d','#ffb703','#b46cf0','#ff4d4d','#ffffff','#ff8fab'];
    s += `<ellipse cx="510" cy="815" rx="310" ry="78" fill="${rg('#8d6a55','#4e3628',.5,.3,.7)}"/><ellipse cx="1160" cy="895" rx="255" ry="62" fill="${rg('#8d6a55','#4e3628',.5,.3,.7)}"/>`;
    for(let i=0;i<26;i++) s += flowerR(240 + r()*540, 760 + r()*80, cs[i%6], .85);
    for(let i=0;i<18;i++) s += flowerR(940 + r()*430, 860 + r()*60, cs[(i+2)%6], .8);
    [[820,640,45],[880,700,48],[830,770,50],[900,845,52],[830,935,56]].forEach(([x,y,w]) => s += `<ellipse cx="${x}" cy="${y+4}" rx="${w}" ry="${w*.4}" fill="#000" opacity=".15"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w*.38}" fill="${rg('#e6e6e6','#9a9a9a',.4,.3,.8)}"/>`);
    if(p === PAL.autumn) for(let i=0;i<70;i++){ const x = r()*1600, y = 560 + r()*430; s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="9" ry="5" fill="${p.leaf[(r()*3)|0]}" transform="rotate(${(r()*180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }
    s += grass(r, 150, 540, 995, grassCols(p)) + tint(p);
    return {bg: s, anim: clouds(p, r)};
  }),

  verger: (p = PAL.day) => build(() => { const r = rng(13);
    let s = landscape(p, r, 600);
    s += treeR(330, 520, 1.3, p.leaf) + treeR(800, 470, 1.4, p.leaf) + treeR(1270, 520, 1.3, p.leaf);
    s += shadow(1035, 895, 95, 14) + `<path d="M960 800 h150 l-20 90 h-110z" fill="${lg(['#d29a5c','#8d5a2b'])}"/><path d="M965 825 h140 M972 852 h126" stroke="#7a4a22" stroke-width="5"/><path d="M975 800 Q1035 740 1095 800" stroke="#7a4a22" stroke-width="8" fill="none"/>`;
    s += grass(r, 180, 640, 995, grassCols(p)) + tint(p);
    return {bg: s, anim: clouds(p, r, 3, 50, 140)};
  }),

  foret: (p = PAL.day) => build(() => { const r = rng(23);
    let s = sky(p, r);
    const farC = p.stars ? ['#1a2a3a','#22364a'] : ['#7fae92','#a5c9b0'];
    for(let i=0;i<15;i++) s += pineR(40 + i*115 + r()*40, 470, .8 + r()*.3, farC);
    s += `<rect y="300" width="1600" height="260" fill="${lg(['rgba(255,255,255,0)', p.stars ? 'rgba(60,80,120,.25)' : 'rgba(235,245,235,.45)'])}"/>`;
    s += `<path d="${ridge(r, 560, 12, 240)}" fill="${lg(p.near)}"/>`;
    for(let i=0;i<8;i++) s += pineR(90 + i*205 + r()*60, 590, 1.15 + r()*.35, p.stars ? ['#0f2418','#1d3a28'] : ['#1f5a33','#3d8a52']);
    if(!p.stars) s += `<g opacity=".1" fill="#fffbe0"><polygon points="420,0 520,0 760,1000 600,1000"/><polygon points="900,0 960,0 1120,1000 1010,1000"/></g>`;
    s += `<path d="M700 1000 Q900 850 760 720 T820 590" stroke="${lg(['#a88f62','#d8c08f'])}" stroke-width="95" fill="none" stroke-linecap="round"/>`;
    const bark = lg(['#3e2614','#7a4b28','#5a3820'],1,0);
    s += `<rect x="105" y="0" width="130" height="1000" fill="${bark}"/><rect x="1395" y="0" width="140" height="1000" fill="${bark}"/>`;
    for(let y=40;y<1000;y+=70) s += `<path d="M${125+r()*80} ${y} q8 25 0 45 M${1415+r()*90} ${y+30} q8 25 0 45" stroke="#2c1a0c" stroke-width="4" fill="none" opacity=".5"/>`;
    s += `<g stroke="${bark}" stroke-width="24" stroke-linecap="round"><path d="M225 260 L380 215 M225 420 L345 398 M1405 230 L1265 185 M1405 400 L1285 378"/></g>`;
    s += bushR(400, 900, 1.15, p.leaf) + bushR(1220, 930, 1.25, p.leaf);
    s += shadow(560, 725, 110, 12) + `<g transform="translate(560 690)"><rect x="-95" y="-30" width="190" height="60" rx="30" fill="${lg(['#9a6a3a','#5c3a1c'])}"/><ellipse cx="95" rx="20" ry="30" fill="${rg('#e3b57c','#a9773f',.5,.5,.7)}"/></g>`;
    s += `<g><rect x="1062" y="720" width="12" height="30" fill="#f4efe6"/><ellipse cx="1068" cy="720" rx="30" ry="17" fill="${rg('#ff6b5b','#a81d1d',.4,.3,.8)}"/><circle cx="1058" cy="714" r="4" fill="#fff"/><circle cx="1078" cy="718" r="3" fill="#fff"/></g>`;
    s += grass(r, 120, 590, 995, grassCols(p)) + tint(p);
    let a = '';
    if(p.stars) for(let i=0;i<26;i++) a += `<circle class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s" cx="${(r()*1600).toFixed(0)}" cy="${(450+r()*500).toFixed(0)}" r="5" fill="#fff59d" filter="url(#sf)"/>`;
    return {bg: s, anim: a};
  }),

  parc: (p = PAL.day) => build(() => { const r = rng(41);
    let s = landscape(p, r);
    s += treeR(160, 470, .95, p.leaf) + treeR(1470, 480, 1.05, p.leaf) + treeR(1010, 420, .55, p.leaf);
    s += `<path d="M0 900 Q500 760 900 830 T1600 760" stroke="${lg(['#d8c49b','#bba476'])}" stroke-width="70" fill="none"/>`;
    // toboggan
    s += shadow(470, 712, 160, 16) + `<g><path d="M360 700 V440 M400 700 V440" stroke="#5c6b78" stroke-width="10"/>${[480,530,580,630].map(y => `<path d="M360 ${y} H400" stroke="#5c6b78" stroke-width="8"/>`).join('')}<rect x="350" y="425" width="90" height="22" fill="${lg(['#ff7a59','#d1492b'])}"/><path d="M440 435 Q520 450 560 600 Q580 680 640 700" stroke="${lg(['#ffd54f','#e0a800'],1,0)}" stroke-width="34" fill="none" stroke-linecap="round"/></g>`;
    // balançoire
    s += shadow(830, 712, 150, 14) + `<g stroke="${lg(['#4a7fc1','#2c5a96'])}" stroke-width="14" stroke-linecap="round" fill="none"><path d="M690 705 L760 440 L830 705 M830 705 L900 440 L970 705 M760 440 H900"/></g><path d="M790 446 V610 M820 446 V610 M845 446 V600 M875 446 V600" stroke="#666" stroke-width="3"/><rect x="782" y="606" width="46" height="10" rx="4" fill="#e53935"/><rect x="838" y="596" width="46" height="10" rx="4" fill="#43a047"/>`;
    // bac à sable
    s += shadow(1150, 880, 170, 14) + `<rect x="1000" y="770" width="300" height="110" rx="10" fill="${lg(['#a9774a','#7a5030'])}"/><rect x="1018" y="784" width="264" height="84" rx="8" fill="${rg('#f5dea4','#d9b86f',.5,.4,.8)}"/>`;
    // banc
    s += shadow(1320, 660, 90, 10) + `<g fill="${lg(['#a3693d','#6e4322'])}"><rect x="1240" y="600" width="170" height="14" rx="4"/><rect x="1240" y="575" width="170" height="12" rx="4"/></g><path d="M1255 614 V655 M1395 614 V655" stroke="#333" stroke-width="7"/>`;
    s += grass(r, 160, 560, 995, grassCols(p)) + tint(p);
    return {bg: s, anim: clouds(p, r)};
  }),

  savane: () => build(() => { const r = rng(43);
    const p = {sky:['#e98d4e','#f6c27a','#fff0c8'], far:['#c7928a','#d9ae95'], mid:['#d8b462','#bf9644'], near:['#e2c06a','#b48b3c'], leaf:['#4c5b22','#6f7f33','#a5b45a'], sun:'sunset'};
    let s = landscape(p, r, 540);
    const acacia = (x,y,k) => shadow(x, y + 130*k, 160*k, 20*k, .35) + `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-10 130 Q-4 40 -40 -30 M5 130 Q10 40 50 -35" stroke="#5b3a1e" stroke-width="16" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-45" rx="190" ry="34" fill="${rg(p.leaf[2], p.leaf[0], .4, .2, .8)}"/><ellipse cx="-60" cy="-62" rx="110" ry="26" fill="${rg(p.leaf[2], p.leaf[1], .4, .2, .8)}"/><ellipse cx="70" cy="-60" rx="100" ry="24" fill="${rg(p.leaf[2], p.leaf[1], .4, .2, .8)}"/></g>`;
    s += acacia(300, 430, 1) + acacia(1380, 400, .8) + acacia(900, 360, .45);
    s += `<ellipse cx="1110" cy="805" rx="185" ry="62" fill="#6e5a30" opacity=".5"/><ellipse cx="1110" cy="800" rx="175" ry="56" fill="${lg(['#8fc7d8','#3d7f99'])}"/>`;
    s += rockR(160, 820, 1.1, ['#c9b49a','#7d6a55']) + rockR(620, 900, .8, ['#c9b49a','#7d6a55']);
    s += grass(r, 220, 560, 995, ['#c49a3e','#a67c2a','#e0c070']) + tint(p);
    return {bg: s, anim: ''};
  }),

  montagne: () => build(() => { const r = rng(47); const p = PAL.snow;
    let s = sky(p, r);
    const peak = (x, h, w, c) => `<polygon points="${x-w},560 ${x},${560-h} ${x+w},560" fill="${lg(c,1,0)}"/><polygon points="${x},${560-h} ${x-w*.28},${560-h*.62} ${x-w*.1},${560-h*.68} ${x+w*.05},${560-h*.6} ${x+w*.3},${560-h*.64}" fill="#fbfdff"/>`;
    s += peak(300, 380, 380, ['#a7b6c8','#6d8199']) + peak(820, 460, 420, ['#b4c2d2','#71859c']) + peak(1350, 360, 380, ['#a7b6c8','#6d8199']);
    s += `<rect y="250" width="1600" height="330" fill="${lg(['rgba(255,255,255,0)','rgba(255,255,255,.45)'])}"/>`;
    s += `<path d="${ridge(r, 560, 20, 220)}" fill="${lg(p.near)}"/>`;
    for(let i=0;i<9;i++) s += pineR(60 + i*190 + r()*50, 560 + r()*30, .7 + r()*.4, ['#18402f','#2f6b4f'], true);
    s += shadow(1210, 655, 170, 16) + `<g><rect x="1080" y="500" width="260" height="150" fill="${lg(['#a66a3c','#6e4322'],1,0)}"/>${[525,550,575,600,625].map(y => `<path d="M1080 ${y} H1340" stroke="#4e2f17" stroke-width="3"/>`).join('')}<polygon points="1055,510 1210,410 1365,510" fill="#fbfdff"/><polygon points="1055,510 1210,410 1210,430 1080,515" fill="#d8e2ec"/><rect x="1180" y="560" width="50" height="90" fill="#4e2f17"/><rect x="1110" y="545" width="45" height="40" fill="#ffd56b" stroke="#fbfdff" stroke-width="5"/><rect x="1265" y="545" width="45" height="40" fill="#ffd56b" stroke="#fbfdff" stroke-width="5"/></g>`;
    s += `<path d="M200 1000 Q350 800 600 700 M240 1000 Q390 800 640 700" stroke="#c9d6e4" stroke-width="6" fill="none"/>`;
    return {bg: s, anim: flakes(r, 80)};
  }),

  chateau: (p = PAL.day) => build(() => { const r = rng(53);
    let s = landscape(p, r, 560);
    const stone = lg(['#d7d2c8','#a49c8e','#8a8275'],1,0), roof = lg(['#3d5bb5','#26408a']);
    const tower = (x, y, w, h, rc) => `<rect x="${x-w/2}" y="${y}" width="${w}" height="${h}" fill="${stone}"/><polygon points="${x-w/2-12},${y} ${x},${y-w*1.2} ${x+w/2+12},${y}" fill="${rc}"/><path d="M${x} ${y-w*1.2} V${y-w*1.2-50}" stroke="#555" stroke-width="4"/><polygon class="sway" points="${x},${y-w*1.2-50} ${x+40},${y-w*1.2-40} ${x},${y-w*1.2-30}" fill="#e53935"/><path d="M${x-10} ${y+50} a10 10 0 0 1 20 0 v30 h-20z" fill="#2b2b33"/>`;
    s += shadow(800, 705, 400, 20);
    s += `<rect x="470" y="330" width="660" height="370" fill="${stone}"/>`;
    for(let x = 470; x < 1130; x += 44) s += `<rect x="${x}" y="300" width="26" height="32" fill="${stone}"/>`;
    for(let y = 360; y < 700; y += 36) for(let x = 470 + ((y/36)%2)*30; x < 1130; x += 60) s += `<rect x="${x}" y="${y}" width="56" height="32" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="2"/>`;
    s += tower(470, 260, 120, 440, roof) + tower(1130, 260, 120, 440, roof) + tower(800, 170, 140, 200, lg(['#d84a3a','#9e2a1f']));
    s += `<path d="M740 700 V590 a60 60 0 0 1 120 0 V700z" fill="${lg(['#6b4322','#3e2412'])}"/><path d="M760 700 V590 M780 700 V580 M800 700 V575 M820 700 V580 M840 700 V590" stroke="#2c180a" stroke-width="3"/>`;
    s += `<rect y="705" width="1600" height="50" fill="${lg(['#5aa2c8','#2e6f94'])}"/><rect x="740" y="700" width="120" height="60" fill="${lg(['#8d5a2b','#5c3a1c'])}"/>`;
    s += grass(r, 150, 760, 995, grassCols(p)) + tint(p);
    return {bg: s, anim: clouds(p, r, 4, 50, 200)};
  }),

  ciel: () => build(() => { const r = rng(59); const p = PAL.day;
    let s = sky({...p, sky:['#2f86d6','#7cc0f0','#e6f5ff']}, r);
    ['#ff4d4d','#ff9f1c','#ffe14d','#4cd964','#3fa9f5','#6a5acd'].forEach((c,i) => s += `<path d="M150 1000 A700 640 0 0 1 1450 1000" stroke="${c}" stroke-width="26" fill="none" opacity=".45" transform="translate(0 ${i*26})"/>`);
    for(let i=0;i<7;i++) s += `<g transform="translate(${100+i*230+r()*60} ${500+r()*260}) scale(${1.1+r()*.8})" opacity=".95"><ellipse rx="110" ry="45" fill="url(#cl)"/><ellipse cx="70" cy="-30" rx="80" ry="55" fill="url(#cl)"/><ellipse cx="-60" cy="-18" rx="64" ry="42" fill="url(#cl)"/></g>`;
    const fields = ['#9fd36f','#7fbf55','#d9c46a','#a9d98a','#c8b25a'];
    for(let i=0;i<10;i++) s += `<polygon points="${i*170-40},1000 ${i*170+150},1000 ${i*170+170},905 ${i*170-10},905" fill="${fields[i%5]}"/>`;
    s += `<rect y="880" width="1600" height="40" fill="${lg(['rgba(255,255,255,.7)','rgba(255,255,255,0)'])}"/>`;
    return {bg: s, anim: clouds(p, r, 5, 60, 420)};
  }),

  mer: (deep = false) => build(() => { const r = rng(5);
    const water = deep ? ['#0d4a7a','#072c52','#02122a'] : ['#6fd6fb','#1d92d4','#0a5e9a'];
    let s = `<rect width="1600" height="1000" fill="${lg(water)}"/>`;
    s += `<g opacity="${deep ? .05 : .1}" fill="#fff"><polygon points="200,0 330,0 540,820 380,820"/><polygon points="700,0 790,0 960,820 840,820"/><polygon points="1200,0 1330,0 1490,820 1330,820"/></g>`;
    s += `<path d="M0 830 Q400 770 800 820 T1600 800 V1000 H0Z" fill="${lg(deep ? ['#5a5f6e','#2d313b'] : ['#f4dca3','#d3b26e'])}"/>`;
    s += rockR(240, 845, 1.3, deep ? ['#5d6a78','#22303d'] : ['#a3aeb8','#5a6672']) + rockR(1390, 830, 1.4, deep ? ['#5d6a78','#22303d'] : ['#a3aeb8','#5a6672']);
    s += `<g stroke-linecap="round" fill="none" stroke-width="16"><path d="M1100 850 V760 M1100 800 L1060 750 M1100 790 L1140 735" stroke="${deep ? '#7e4bb0' : '#ff6f91'}"/><path d="M560 860 V780 M560 815 L525 770 M560 805 L600 760" stroke="${deep ? '#2f8f8a' : '#ff9f45'}"/></g>`;
    let a = '';
    for(let i=0;i<14;i++){ const x = 40 + r()*1520, h = 120 + r()*200; a += `<path class="sway" style="animation-delay:-${(r()*3).toFixed(2)}s" d="M${x.toFixed(0)} 870 q-25 ${(-h/3).toFixed(0)} 0 ${(-h/2).toFixed(0)} q25 ${(-h/3).toFixed(0)} 0 ${(-h/2).toFixed(0)}" fill="none" stroke="${i%2 ? '#2e8f58' : '#46ad6c'}" stroke-width="13" stroke-linecap="round" opacity="${deep ? .6 : 1}"/>`; }
    for(let i=0;i<32;i++) a += `<circle class="rise" style="animation-delay:-${(r()*7).toFixed(2)}s" cx="${(r()*1600).toFixed(0)}" cy="${(300+r()*500).toFixed(0)}" r="${(4+r()*10).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`;
    if(deep) for(let i=0;i<30;i++) a += `<circle class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s" cx="${(r()*1600).toFixed(0)}" cy="${(r()*800).toFixed(0)}" r="3" fill="#9ff3ff" filter="url(#sf)"/>`;
    return {bg: s, anim: a};
  }),

  plage: () => build(() => { const r = rng(61); const p = PAL.day;
    let s = sky(p, r);
    s += `<rect y="380" width="1600" height="200" fill="${lg(['#2a7fc0','#4fb0de','#8fd6ea'])}"/>`;
    for(let i=0;i<18;i++){ const y = 400 + r()*150, x = r()*1600; s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q20 -8 40 0 t40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".5"/>`; }
    s += `<path d="M0 560 Q400 530 800 565 T1600 550 V1000 H0Z" fill="${lg(['#e8d29e','#f3dfaa','#e2c180'])}"/>`;
    s += `<path d="M0 565 Q400 540 800 572 T1600 556" stroke="#fff" stroke-width="10" fill="none" opacity=".7"/>`;
    s += shadow(1480, 650, 160, 18) + `<path d="M1480 650 Q1450 470 1380 310" stroke="${lg(['#a9773f','#6e4a22'],1,0)}" stroke-width="30" fill="none" stroke-linecap="round"/>`;
    for(let k=0;k<6;k++){ const a = -160 + k*55; s += `<path d="M1380 310 q${Math.cos(a*Math.PI/180)*120} ${Math.sin(a*Math.PI/180)*90 - 20} ${Math.cos(a*Math.PI/180)*230} ${Math.sin(a*Math.PI/180)*150 + 30}" stroke="${k%2 ? '#2f7d32' : '#43a047'}" stroke-width="26" fill="none" stroke-linecap="round"/>`; }
    s += shadow(420, 750, 140, 16) + `<path d="M420 760 V470" stroke="#eee" stroke-width="10"/><path d="M250 520 Q420 380 590 520Z" fill="${lg(['#ff5252','#c62828'])}"/><path d="M335 455 Q420 380 420 520 Z" fill="#fff" opacity=".85"/><path d="M505 455 Q420 380 420 520Z" fill="#fff" opacity=".85"/>`;
    s += `<polygon points="560,860 860,840 900,930 590,955" fill="${lg(['#4fc3f7','#0288d1'])}"/><path d="M575 885 L875 865 M583 910 L885 890" stroke="#fff" stroke-width="8" opacity=".8"/>`;
    s += shadow(1160, 840, 130, 14) + `<g fill="${lg(['#efd08f','#c9a462'])}"><rect x="1060" y="740" width="200" height="90"/><rect x="1040" y="690" width="60" height="140"/><rect x="1220" y="690" width="60" height="140"/><rect x="1125" y="650" width="70" height="110"/></g><polygon points="1160,610 1135,650 1185,650" fill="#e53935"/>`;
    s += rockR(160, 640, .8, ['#bfae96','#7a6a55']);
    return {bg: s, anim: clouds(p, r, 3, 60, 220)};
  }),

  banquise: () => build(() => { const r = rng(67);
    let s = sky({sky:['#6ea6dc','#b5d6f1','#eaf4fb'], sun:'pale'}, r);
    s += `<rect y="470" width="1600" height="530" fill="${lg(['#3c7fb0','#1d4f7a','#123a5c'])}"/>`;
    const berg = (pts, c) => `<polygon points="${pts}" fill="${lg(c,1,0)}"/>`;
    s += berg('120,480 220,330 300,370 380,480', ['#ffffff','#bcd6ea']) + berg('1150,480 1260,300 1330,340 1420,280 1500,480', ['#ffffff','#a9c8e2']);
    s += `<rect y="470" width="1600" height="30" fill="#fff" opacity=".25"/>`;
    const floe = (x,y,rx,ry) => `<ellipse cx="${x}" cy="${y+16}" rx="${rx}" ry="${ry}" fill="#8fb4d3"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${rg('#ffffff','#d5e6f3',.4,.3,.9)}"/>`;
    s += floe(420, 700, 400, 110) + floe(1180, 820, 400, 120) + floe(1350, 590, 170, 40);
    s += shadow(330, 700, 130, 14) + `<path d="M220 700 A110 100 0 0 1 440 700Z" fill="${rg('#ffffff','#c7dbec',.4,.3,.9)}"/><path d="M230 660 H430 M250 625 H410 M290 595 H370 M280 700 V660 M340 700 V660 M400 700 V660 M310 660 V625 M370 660 V625" stroke="#9fbcd6" stroke-width="3"/><path d="M300 700 a30 30 0 0 1 60 0z" fill="#3a5f80"/>`;
    return {bg: s, anim: flakes(r, 50)};
  }),

  jungle: () => build(() => { const r = rng(71);
    let s = `<rect width="1600" height="1000" fill="${lg(['#0f3d24','#1f6b3a','#2e7d45'])}"/>`;
    s += `<g opacity=".12" fill="#fffbe0"><polygon points="500,0 600,0 820,1000 660,1000"/><polygon points="1000,0 1060,0 1200,1000 1100,1000"/></g>`;
    const trunk = lg(['#3e2614','#6b4423','#4a2e17'],1,0);
    [[180,70],[720,50],[1300,80]].forEach(([x,w]) => s += `<rect x="${x}" y="0" width="${w}" height="900" fill="${trunk}"/>`);
    const leaf = (x,y,a,k,c) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0 Q90 -60 200 0 Q90 60 0 0Z" fill="${c}"/><path d="M0 0 H190" stroke="#0b2e18" stroke-width="3" opacity=".5"/></g>`;
    const cols = ['#2e8b57','#3fa66b','#1f6e44','#56b97a'];
    for(let i=0;i<70;i++) s += leaf(r()*1600, r()*430, r()*360, .5 + r()*.8, cols[i%4]);
    for(let i=0;i<9;i++){ const x = 60 + r()*1500; s += `<path d="M${x.toFixed(0)} 0 q${(30-r()*60).toFixed(0)} 200 ${(10-r()*20).toFixed(0)} ${(300+r()*250).toFixed(0)}" stroke="#2f6b2a" stroke-width="7" fill="none"/>`; }
    s += `<path d="${ridge(r, 640, 14, 220)}" fill="${lg(['#3c7a35','#255a22'])}"/>`;
    s += `<rect y="830" width="1600" height="170" fill="${lg(['#3a9a9a','#1d6a72'])}"/><path d="M0 835 Q400 815 800 838 T1600 828" stroke="#bff" stroke-width="5" fill="none" opacity=".4"/>`;
    for(let i=0;i<40;i++) s += leaf(r()*1600, 640 + r()*170, 180 + r()*180, .4 + r()*.4, cols[(i+1)%4]);
    for(let i=0;i<10;i++) s += flowerR(r()*1600, 690 + r()*120, i%2 ? '#ff4f81' : '#ffb703', 1.2);
    return {bg: s, anim: ''};
  }),

  ville: () => build(() => { const r = rng(73); const p = PAL.day;
    let s = sky(p, r);
    const cols = [['#e8b07a','#c98a52'],['#9fc3e0','#6f9cc4'],['#f2d38a','#d6ae58'],['#e6928f','#c46a67'],['#b8d8a8','#88b678']];
    for(let i=0;i<5;i++){
      const x = i*320, h = 360 + (i%2)*80, y = 600 - h;
      s += `<rect x="${x}" y="${y}" width="320" height="${h}" fill="${lg(cols[i],1,0)}"/><rect x="${x}" y="${y}" width="320" height="16" fill="#000" opacity=".15"/>`;
      for(let wy = y + 40; wy < 470; wy += 85) for(let wx = x + 35; wx < x + 300; wx += 95)
        s += `<rect x="${wx}" y="${wy}" width="55" height="62" fill="${lg(['#d8eefb','#7fa8c8'])}" stroke="#fff" stroke-width="5"/><path d="M${wx+27} ${wy} V${wy+62}" stroke="#fff" stroke-width="3"/>`;
      s += `<path d="M${x+20} 500 H${x+300} L${x+290} 540 H${x+30}Z" fill="${['#e53935','#1e88e5','#43a047','#fb8c00','#8e24aa'][i]}"/>${[0,1,2,3,4,5,6].map(k => `<path d="M${x+20+k*40} 500 L${x+30+k*40} 540" stroke="#fff" stroke-width="10" opacity=".7"/>`).join('')}<rect x="${x+40}" y="540" width="240" height="60" fill="${lg(['#cfe6f5','#88aec9'])}"/>`;
    }
    s += `<rect y="600" width="1600" height="90" fill="${lg(['#cfcfcf','#a9a9a9'])}"/><rect y="686" width="1600" height="12" fill="#8a8a8a"/>`;
    s += `<rect y="698" width="1600" height="210" fill="${lg(['#5a5f66','#3b4047'])}"/>`;
    for(let x = 0; x < 1600; x += 180) s += `<rect x="${x+40}" y="796" width="100" height="12" fill="#f5f5f5" opacity=".85"/>`;
    for(let k=0;k<8;k++) s += `<rect x="${640+k*42}" y="705" width="26" height="195" fill="#f5f5f5" opacity=".9"/>`;
    s += `<rect y="908" width="1600" height="92" fill="${lg(['#c6c6c6','#9e9e9e'])}"/>`;
    [150,950,1500].forEach(x => s += shadow(x, 690, 40, 6) + `<path d="M${x} 690 V420 Q${x} 395 ${x+40} 395" stroke="#2f3a44" stroke-width="10" fill="none"/><ellipse cx="${x+46}" cy="400" rx="18" ry="10" fill="#fff59d"/>`);
    return {bg: s, anim: clouds(p, r, 3, 50, 120)};
  }),

  marche: () => build(() => { const r = rng(79); const p = PAL.day;
    let s = sky(p, r);
    s += `<rect y="250" width="1600" height="300" fill="${lg(['#d9c9b0','#bfa88a'])}"/>`;
    for(let x = 30; x < 1600; x += 140) s += `<rect x="${x}" y="300" width="70" height="90" fill="#8fa7b8" stroke="#efe6d6" stroke-width="6"/>`;
    s += `<rect y="550" width="1600" height="450" fill="${lg(['#b9ab97','#8f826f'])}"/>`;
    for(let y = 570; y < 1000; y += 34) for(let x = (y/34%2)*30; x < 1600; x += 62) s += `<ellipse cx="${x}" cy="${y}" rx="27" ry="13" fill="#000" opacity=".07"/>`;
    const stall = (x, c) => {
      let t = shadow(x+200, 680, 220, 16) + `<rect x="${x+15}" y="300" width="12" height="380" fill="#6e4322"/><rect x="${x+373}" y="300" width="12" height="380" fill="#6e4322"/>`;
      for(let k=0;k<8;k++) t += `<rect x="${x+k*50}" y="260" width="50" height="70" fill="${k%2 ? '#fff' : c}"/>`;
      t += `<path d="M${x} 330 ${[0,1,2,3,4,5,6,7].map(k => `q25 22 50 0`).join(' ')}" fill="${c}"/>`;
      t += `<rect x="${x}" y="520" width="400" height="160" fill="${lg(['#b98552','#7a5030'])}"/><rect x="${x-10}" y="512" width="420" height="16" fill="#d9a46b"/>`;
      for(let k=0;k<3;k++) t += `<rect x="${x+20+k*130}" y="560" width="110" height="90" fill="${lg(['#d6b07a','#a67c48'])}"/><path d="M${x+20+k*130} 590 h110 M${x+20+k*130} 620 h110" stroke="#7a5030" stroke-width="4"/>`;
      return t;
    };
    s += stall(40, '#e53935') + stall(600, '#1e88e5') + stall(1160, '#43a047');
    return {bg: s, anim: clouds(p, r, 3, 50, 160)};
  }),

  cuisine: () => build(() => { const r = rng(17);
    let s = room(['#fff6e6','#f1e2c8'], ['#d7a46d','#a87444'], {planks:true});
    for(let x = 0; x < 1600; x += 80) for(let y = 470; y < 600; y += 65) s += `<rect x="${x+3}" y="${y+3}" width="74" height="59" rx="5" fill="${((x/80 + (y-470)/65)%2) ? '#cfe6f1' : '#e9f5fa'}"/>`;
    s += windowR(1130, 90, 330, 260);
    s += `<path d="M1100 70 q90 120 0 310 h-40 v-310z" fill="${lg(['#ff9fb9','#e2728f'],1,0)}"/><path d="M1490 70 q-90 120 0 310 h40 v-310z" fill="${lg(['#e2728f','#ff9fb9'],1,0)}"/>`;
    s += shadow(935, 250, 70, 10, .25) + `<circle cx="930" cy="170" r="70" fill="${rg('#ffffff','#e6e1d8',.4,.35,.8)}" stroke="#e5893f" stroke-width="10"/><path d="M930 170 V125 M930 170 H965" stroke="#444" stroke-width="7" stroke-linecap="round"/>`;
    s += shelfR(100, 270, 700) + shelfR(100, 440, 700);
    s += shadow(800, 960, 820, 30, .3) + `<polygon points="0,640 1600,640 1600,1000 0,1000" fill="${lg(['#e3b27a','#c48b52','#a06a38'])}"/><rect y="628" width="1600" height="20" fill="${lg(['#f0c590','#b98247'])}"/>`;
    for(const y of [700,780,870,960]) s += `<path d="M0 ${y} Q800 ${y-14} 1600 ${y}" stroke="#8d5a2b" stroke-width="3" fill="none" opacity=".25"/>`;
    s += `<ellipse cx="1300" cy="905" rx="170" ry="38" fill="#fff" opacity=".35"/>`;
    return {bg: s, anim: ''};
  }),

  chambre: () => build(() => { const r = rng(29);
    let s = room(['#ffe1ec','#f6c9da'], ['#e3b47e','#b98247'], {planks:true});
    for(let i=0;i<70;i++) s += `<circle cx="${(r()*1600).toFixed(0)}" cy="${(r()*590).toFixed(0)}" r="7" fill="#fff" opacity=".55"/>`;
    s += windowR(160, 90, 330, 260);
    s += shelfR(640, 330, 620);
    s += shadow(1310, 760, 280, 22) + `<g transform="translate(1060 420)"><rect width="40" height="320" rx="10" fill="${lg(['#b56a3a','#7a4320'],1,0)}"/><rect x="460" width="40" height="320" rx="10" fill="${lg(['#b56a3a','#7a4320'],1,0)}"/>
      <rect x="0" y="95" width="500" height="150" rx="20" fill="${lg(['#ffffff','#e3e3e3'])}"/><path d="M0 125 Q250 105 500 125 V270 Q250 285 0 270Z" fill="${lg(['#7d9cff','#4f6fe0'])}"/>
      <g fill="#ffd54f">${[60,160,260,360,450].map(x => `<circle cx="${x}" cy="200" r="13"/>`).join('')}</g><rect x="50" y="62" width="150" height="62" rx="26" fill="${rg('#ffffff','#dcdcdc',.4,.3,.9)}"/></g>`;
    s += `<ellipse cx="640" cy="865" rx="395" ry="108" fill="#000" opacity=".12"/><ellipse cx="640" cy="858" rx="390" ry="104" fill="${rg('#ffe08a','#f2b52d',.5,.4,.8)}"/><ellipse cx="640" cy="858" rx="300" ry="78" fill="${rg('#4ee0b2','#06a57a',.5,.4,.8)}"/><ellipse cx="640" cy="858" rx="200" ry="50" fill="${rg('#ff7a95','#e0405f',.5,.4,.8)}"/>`;
    s += shadow(165, 840, 120, 14) + `<g transform="translate(60 660)"><rect width="210" height="170" rx="12" fill="${lg(['#ef5350','#b71c1c'],1,0)}"/><rect y="-22" width="210" height="42" rx="10" fill="${lg(['#d32f2f','#8e1414'])}"/><circle cx="105" cy="85" r="26" fill="${rg('#fff59d','#f9a825',.4,.4,.8)}"/></g>`;
    return {bg: s, anim: ''};
  }),

  sdb: () => build(() => { const r = rng(83);
    let s = room(['#e6f4f8','#c9e4ec'], ['#f4f4f4','#d6dde2'], {tiles:'#9fc6d6'});
    for(let x = 0; x < 1600; x += 70) for(let y = 330; y < 600; y += 70) s += `<rect x="${x+2}" y="${y+2}" width="66" height="66" rx="4" fill="${((x/70+(y-330)/70)%2) ? '#bfe0ea' : '#d9eef4'}"/>`;
    s += `<rect x="150" y="90" width="300" height="220" rx="110" fill="${lg(['#e8f6ff','#a9cfe6'])}" stroke="${lg(['#f0d08a','#c9a45a'])}" stroke-width="14"/><polygon points="200,110 260,110 190,280 160,250" fill="#fff" opacity=".35"/>`;
    s += shelfR(160, 370, 300);
    s += shadow(300, 700, 150, 14) + `<path d="M200 470 H400 Q400 560 300 570 Q200 560 200 470Z" fill="${rg('#ffffff','#d5dde2',.4,.3,.9)}"/><rect x="285" y="570" width="30" height="130" fill="${lg(['#f5f5f5','#cfd6db'],1,0)}"/><path d="M300 470 V440 H330" stroke="#b0bec5" stroke-width="10" fill="none"/>`;
    s += shadow(1200, 830, 330, 22) + `<path d="M880 520 H1520 Q1520 800 1400 810 H1000 Q880 800 880 520Z" fill="${rg('#ffffff','#d0dae0',.4,.25,.95)}"/><rect x="870" y="505" width="660" height="30" rx="14" fill="${lg(['#ffffff','#dfe6ea'])}"/><path d="M960 810 l-15 40 M1440 810 l15 40" stroke="#c9a45a" stroke-width="14" stroke-linecap="round"/>`;
    s += `<path d="M1450 505 V380 Q1450 350 1420 350 H1380" stroke="#b0bec5" stroke-width="12" fill="none"/>`;
    s += `<ellipse cx="640" cy="905" rx="170" ry="48" fill="${rg('#81d4fa','#2a8cc7',.5,.4,.8)}"/>`;
    s += `<path d="M560 200 H740" stroke="#9e9e9e" stroke-width="10"/><rect x="590" y="200" width="120" height="190" rx="10" fill="${lg(['#ffcc80','#f19a3e'])}"/>`;
    let a = '';
    for(let i=0;i<22;i++) a += `<circle class="rise" style="animation-delay:-${(r()*7).toFixed(2)}s" cx="${(920+r()*580).toFixed(0)}" cy="${(500+r()*30).toFixed(0)}" r="${(8+r()*14).toFixed(0)}" fill="${rg('#ffffff','#cdeaf7',.35,.3,.8)}" opacity=".85"/>`;
    return {bg: s, anim: a};
  }),

  classe: () => build(() => { const r = rng(89);
    let s = room(['#fbf1da','#efdcb5'], ['#d4a56c','#a8763f'], {planks:true});
    s += shadow(650, 450, 380, 16) + `<rect x="290" y="110" width="720" height="320" rx="8" fill="${lg(['#8d5a2b','#5c3a1c'])}"/><rect x="310" y="128" width="680" height="284" fill="${lg(['#2f5d4a','#1f4436'])}"/>`;
    s += `<g stroke="#f5f5f5" stroke-width="5" fill="none" opacity=".75" stroke-linecap="round"><circle cx="420" cy="220" r="40"/><path d="M420 160 V170 M420 270 V280 M360 220 H370 M470 220 H480"/><path d="M560 330 L640 250 L720 330 Z M580 330 V380 H700 V330"/><path d="M800 300 q30 -60 60 0 t60 0 t60 0"/></g><rect x="320" y="428" width="660" height="14" fill="#a87444"/>`;
    s += windowR(1180, 110, 300, 260);
    s += shelfR(1110, 240, 400) + shelfR(1110, 400, 400);
    const desk = (x, y) => shadow(x+130, y+150, 140, 14) + `<polygon points="${x},${y} ${x+260},${y} ${x+280},${y+40} ${x-20},${y+40}" fill="${lg(['#e9c48f','#c69a5e'])}"/><path d="M${x} ${y+40} V${y+150} M${x+260} ${y+40} V${y+150}" stroke="#7a8a96" stroke-width="10"/>`;
    s += desk(170, 620) + desk(670, 620) + desk(1170, 620);
    return {bg: s, anim: ''};
  }),

  espace: () => build(() => { const r = rng(31);
    let s = sky({sky:['#04061a','#1d1650','#3a2880'], stars:true}, r);
    s += `<ellipse cx="500" cy="300" rx="420" ry="160" fill="#b06ad6" opacity=".2" filter="url(#glow)"/><ellipse cx="1000" cy="520" rx="380" ry="120" fill="#4fc3f7" opacity=".14" filter="url(#glow)"/>`;
    s += `<circle cx="1310" cy="230" r="190" fill="#ffb27a" opacity=".2" filter="url(#glow)"/><circle cx="1310" cy="230" r="150" fill="${rg('#ffd2a6','#c2562a',.35,.3,.8)}"/><path d="M1170 200 Q1310 170 1450 210 M1165 260 Q1310 240 1455 270" stroke="#a94a22" stroke-width="16" fill="none" opacity=".5"/>`;
    s += `<ellipse cx="1310" cy="235" rx="265" ry="50" fill="none" stroke="${lg(['#ffe2b0','#c99a5e'],1,0)}" stroke-width="16" transform="rotate(-12 1310 235)"/>`;
    s += `<path d="M0 830 Q400 760 800 800 T1600 780 V1000 H0Z" fill="${lg(['#cfd2e3','#8d90a8'])}"/>`;
    [[250,880,90,25],[900,900,120,30],[1400,870,70,20],[620,950,60,16]].forEach(([x,y,a,b]) => s += `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${lg(['#7d8099','#b9bcd0'])}"/>`);
    return {bg: s, anim: ''};
  }),
};

/* ---------- Premier plan (cachettes) ---------- */
const FRONT = {
  bush:   (x,y,p) => { const f = rg((p||PAL.day).leaf[2], (p||PAL.day).leaf[0], .35, .25, .8); return `<g transform="translate(${x} ${y})"><ellipse cx="-55" cy="28" rx="72" ry="45" fill="${f}"/><ellipse cx="55" cy="30" rx="75" ry="45" fill="${f}"/><ellipse cx="0" cy="10" rx="78" ry="52" fill="${f}"/></g>`; },
  leaves: (x,y,p) => { const f = rg((p||PAL.day).leaf[2], (p||PAL.day).leaf[0], .35, .3, .8); return `<g transform="translate(${x} ${y})"><circle cx="-48" cy="20" r="46" fill="${f}"/><circle cx="48" cy="22" r="46" fill="${f}"/><circle cx="0" cy="10" r="52" fill="${f}"/></g>`; },
  rock:   (x,y) => `<g transform="translate(${x} ${y})"><path d="M-115 70 Q-110 0 -40 -12 Q30 -24 90 0 Q125 30 115 70Z" fill="${rg('#b9c3cc','#5f6b77',.35,.2,.9)}"/></g>`,
  basket: (x,y) => `<g transform="translate(${x} ${y})"><path d="M-100 0 H100 L80 75 H-80Z" fill="${lg(['#d6a066','#8d5a2b'])}"/><path d="M-95 22 H95 M-88 47 H88" stroke="#7a4a22" stroke-width="6" fill="none"/><path d="M-70 0 Q0 -60 70 0" stroke="#7a4a22" stroke-width="9" fill="none"/></g>`,
  cushion:(x,y) => `<g transform="translate(${x} ${y})"><rect x="-100" y="0" width="200" height="80" rx="32" fill="${rg('#ffd0dc','#e98aa5',.4,.3,.9)}"/></g>`,
  crater: (x,y) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="30" rx="115" ry="48" fill="${lg(['#c4c7da','#80839b'])}"/><ellipse cx="0" cy="18" rx="85" ry="22" fill="${lg(['#8d90a8','#c9cce0'])}"/></g>`,
  floe:   (x,y) => `<g transform="translate(${x} ${y})"><path d="M-110 70 L-90 10 L-40 -15 L20 -5 L80 -20 L110 70Z" fill="${lg(['#ffffff','#bcd6ea'],1,0)}"/></g>`,
  crate:  (x,y) => `<g transform="translate(${x} ${y})"><rect x="-90" y="0" width="180" height="85" fill="${lg(['#d6b07a','#a67c48'])}"/><path d="M-90 28 h180 M-90 56 h180" stroke="#7a5030" stroke-width="5"/></g>`,
  car:    (x,y) => `<g transform="translate(${x} ${y})"><rect x="-120" y="5" width="240" height="65" rx="22" fill="${lg(['#ef5350','#b71c1c'])}"/><path d="M-70 5 Q-55 -40 0 -40 Q55 -40 70 5Z" fill="${lg(['#bfe3f7','#7fb2d6'])}"/><circle cx="-70" cy="72" r="22" fill="#222"/><circle cx="70" cy="72" r="22" fill="#222"/></g>`,
  towel:  (x,y) => `<g transform="translate(${x} ${y})"><path d="M-110 10 Q0 -10 110 10 V75 H-110Z" fill="${lg(['#ffd54f','#f9a825'])}"/><path d="M-110 30 Q0 10 110 30" stroke="#fff" stroke-width="8" fill="none" opacity=".7"/></g>`,
};
function front(hides, p){
  DEFS = []; GID = 500;
  const body = hides.map(h => FRONT[h[2]](h[0]*16, h[1]*10, p)).join('');
  return wrap(DEFS.join(''), body, 'bg');
}
