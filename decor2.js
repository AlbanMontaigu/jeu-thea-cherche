/* =====================================================================
   DÉCORS — deuxième série (28/11/2026) : Noël, potager, mare, pique-nique,
   désert, anniversaire, gare, dinosaures, cirque, boulangerie.
   Mêmes briques que decor.js (build, landscape, treeR, bushR, room…).
   ===================================================================== */

function palmR(x, y, s = 1){
  let t = shadow(x, y + 10*s, 120*s, 16*s) + `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q-25 -170 -80 -330" stroke="${lg(['#a9773f','#6e4a22'],1,0)}" stroke-width="28" fill="none" stroke-linecap="round"/>`;
  for(let k=0;k<6;k++){ const a = (-160 + k*55) * Math.PI/180; t += `<path d="M-80 -330 q${(Math.cos(a)*110).toFixed(0)} ${(Math.sin(a)*80 - 20).toFixed(0)} ${(Math.cos(a)*210).toFixed(0)} ${(Math.sin(a)*140 + 30).toFixed(0)}" stroke="${k%2 ? '#2f7d32' : '#43a047'}" stroke-width="24" fill="none" stroke-linecap="round"/>`; }
  return t + `</g>`;
}
function cactusR(x, y, s = 1){
  const f = lg(['#7cb342','#4a7d22','#33601a'],1,0);
  return shadow(x, y, 70*s, 12*s) + `<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><rect x="-22" y="-210" width="44" height="210" rx="22"/><path d="M-22 -100 h-38 a18 18 0 0 1 -18 -18 v-50 a14 14 0 0 1 28 0 v40 h28z"/><path d="M22 -130 h34 a18 18 0 0 0 18 -18 v-40 a14 14 0 0 0 -28 0 v30 h-24z"/></g>`;
}
function fernR(x, y, s = 1, c = ['#2e7d32','#66bb6a']){
  let t = `<g transform="translate(${x} ${y}) scale(${s})">`;
  for(let k=0;k<7;k++){ const a = -150 + k*20; t += `<path d="M0 0 q${(Math.cos(a*Math.PI/180)*70).toFixed(0)} ${(Math.sin(a*Math.PI/180)*90).toFixed(0)} ${(Math.cos(a*Math.PI/180)*150).toFixed(0)} ${(Math.sin(a*Math.PI/180)*120).toFixed(0)}" stroke="${c[k%2]}" stroke-width="16" fill="none" stroke-linecap="round"/>`; }
  return t + `</g>`;
}
function reedsR(x, y, s = 1){
  let t = `<g transform="translate(${x} ${y}) scale(${s})">`;
  for(let k=0;k<7;k++){ const dx = -60 + k*20, h = 140 + (k%3)*40; t += `<path d="M${dx} 0 q${k%2 ? 10 : -10} ${-h/2} ${k%2 ? 4 : -4} ${-h}" stroke="${k%2 ? '#5d8a2e' : '#7ba640'}" stroke-width="7" fill="none" stroke-linecap="round"/>`; if(k%2 === 0) t += `<rect x="${dx-8}" y="${-h-10}" width="14" height="44" rx="7" fill="#6d4426"/>`; }
  return t + `</g>`;
}
function giftR(x, y, w, h, c){
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${lg([c[0], c[1]])}"/><rect x="${x+w/2-8}" y="${y}" width="16" height="${h}" fill="${c[2]}"/><rect x="${x}" y="${y+h/2-7}" width="${w}" height="14" fill="${c[2]}"/><path d="M${x+w/2} ${y} q-30 -30 -34 -4 q4 10 34 4 q30 -30 34 -4 q-4 10 -34 4" fill="${c[2]}"/>`;
}

Object.assign(DECOR, {
  /* ---------------- Noël : salon, sapin, cheminée, fenêtre sous la neige ---------------- */
  noel: () => build(() => { const r = rng(97);
    let s = room(['#f6e7d0','#ead2ad'], ['#a8683a','#7a4826'], {planks:true});
    for(let x = 0; x < 1600; x += 64) s += `<rect x="${x}" y="0" width="22" height="606" fill="#e9cfa6" opacity=".45"/>`;
    s += windowR(640, 100, 300, 240, PAL.night, false);
    for(let i=0;i<18;i++) s += `<circle cx="${(650 + r()*280).toFixed(0)}" cy="${(110 + r()*220).toFixed(0)}" r="${(2+r()*3).toFixed(1)}" fill="#fff"/>`;
    // guirlande lumineuse en haut
    s += `<path d="M0 40 Q200 110 400 40 T800 40 T1200 40 T1600 40" stroke="#2e5a2a" stroke-width="10" fill="none"/>`;
    // cheminée
    s += shadow(1300, 640, 260, 20) + `<rect x="1060" y="380" width="480" height="260" fill="${lg(['#c6b5a3','#8f7d6b'],1,0)}"/>`;
    for(let y = 400; y < 640; y += 40) for(let x = 1060 + ((y/40)%2)*40; x < 1540; x += 80) s += `<rect x="${x}" y="${y}" width="76" height="36" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="3"/>`;
    s += `<rect x="1040" y="356" width="520" height="32" rx="6" fill="${lg(['#8d5a2b','#5c3a1c'])}"/><path d="M1180 640 V500 a120 100 0 0 1 240 0 V640z" fill="#1d1410"/>`;
    s += `<circle cx="1300" cy="590" r="90" fill="#ff9a3c" opacity=".35" filter="url(#glow)"/><path d="M1240 640 q20 -90 40 -40 q15 -70 30 -10 q20 -60 30 10 q15 -30 20 40z" fill="${lg(['#ffe082','#ff7043'])}"/><rect x="1220" y="626" width="160" height="16" rx="6" fill="#5c3a1c"/>`;
    // sapin
    s += shadow(300, 735, 230, 22);
    const tr = [[230,600,300],[190,450,160],[145,300,20]];
    s += `<rect x="275" y="590" width="50" height="140" fill="${lg(['#6d4c41','#3e2a22'],1,0)}"/><rect x="230" y="680" width="140" height="60" rx="8" fill="${lg(['#c62828','#8e1414'])}"/>`;
    for(const [w,b,top] of tr) s += `<polygon points="${300-w},${b} 300,${top} 300,${b}" fill="#2f7a45"/><polygon points="300,${top} ${300+w},${b} 300,${b}" fill="#1f5a33"/>`;
    s += `<polygon points="300,-8 312,22 344,22 318,40 328,72 300,52 272,72 282,40 256,22 288,22" fill="${lg(['#fff59d','#fbc02d'])}"/>`;
    s += `<path d="M180 260 Q300 330 420 250 M130 410 Q300 490 470 400 M90 560 Q300 640 510 550" stroke="#ffd54f" stroke-width="6" fill="none" opacity=".8"/>`;
    const bc = ['#e53935','#1e88e5','#fdd835','#8e24aa','#ffffff'];
    for(let i=0;i<20;i++){ const t = r(), y = 60 + t*520, hw = 20 + t*190, x = 300 + (r()*2-1)*hw*.8; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="12" fill="${rg('#ffffff', bc[i%5], .3, .3, .7)}"/>`; }
    // cadeaux au pied
    s += giftR(70, 690, 120, 90, ['#42a5f5','#1565c0','#ffeb3b']) + giftR(420, 700, 110, 80, ['#ef5350','#b71c1c','#fff']) + giftR(500, 740, 80, 60, ['#66bb6a','#2e7d32','#e53935']);
    s += `<ellipse cx="800" cy="880" rx="420" ry="90" fill="${rg('#e57373','#b71c1c',.5,.4,.8)}" opacity=".9"/><ellipse cx="800" cy="880" rx="330" ry="66" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="20 14" opacity=".7"/>`;
    let a = '';
    for(let i=0;i<16;i++) a += `<circle class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s" cx="${(i*100+50).toFixed(0)}" cy="${(40 + Math.abs(Math.sin((i*100+50)/400*Math.PI))*60).toFixed(0)}" r="10" fill="${bc[i%4]}" filter="url(#sf)"/>`;
    for(let i=0;i<10;i++){ const t = (i+.5)/10; a += `<circle class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s" cx="${(300 + (i%2 ? 1 : -1)*(40 + t*150)).toFixed(0)}" cy="${(120 + t*440).toFixed(0)}" r="7" fill="#fff59d" filter="url(#sf)"/>`; }
    return {bg: s, anim: a};
  }),

  /* ---------------- Potager ---------------- */
  potager: (p = PAL.day) => build(() => { const r = rng(103);
    let s = landscape(p, r, 470);
    s += treeR(1480, 380, .8, p.leaf);
    s += fenceR(0, 1300, 470, 85);
    s += shadow(1420, 860, 90, 14) + `<g transform="translate(1420 560)"><path d="M0 300 V0 M-110 70 H110" stroke="#7a5030" stroke-width="16" stroke-linecap="round"/><path d="M-70 60 H70 L55 190 H-55Z" fill="${lg(['#5c8fd6','#2f5d9e'])}"/><circle cy="-20" r="45" fill="${rg('#f7dc9a','#d9a85a',.4,.3,.8)}"/><path d="M-70 -40 Q0 -120 70 -40Z" fill="${lg(['#e9c46a','#b8892a'])}"/><path d="M-95 -40 H95" stroke="#b8892a" stroke-width="12"/><circle cx="-15" cy="-25" r="5" fill="#333"/><circle cx="15" cy="-25" r="5" fill="#333"/><path d="M-15 -5 Q0 6 15 -5" stroke="#333" stroke-width="4" fill="none"/></g>`;
    const bed = (y, h) => `<rect x="90" y="${y+10}" width="1180" height="${h}" rx="30" fill="#3d2a18" opacity=".35"/><rect x="90" y="${y}" width="1180" height="${h}" rx="30" fill="${rg('#8d6a55','#4e3628',.5,.3,.9)}"/>`;
    s += bed(590, 70) + bed(705, 85) + bed(840, 100);
    for(const [y,k] of [[600,.5],[718,.65],[858,.8]]) for(let x = 140; x < 1250; x += 90 + r()*40){
      s += `<g transform="translate(${x.toFixed(0)} ${y}) scale(${k})">${[-30,0,30].map(a => `<ellipse cx="0" cy="-22" rx="12" ry="32" fill="${p.leaf[1]}" transform="rotate(${a})"/>`).join('')}</g>`;
    }
    s += grass(r, 120, 480, 995, grassCols(p)) + tint(p);
    return {bg: s, anim: clouds(p, r, 3, 60, 220)};
  }),

  /* ---------------- Mare ---------------- */
  mare: (p = PAL.day) => build(() => { const r = rng(107);
    let s = landscape(p, r, 470);
    s += treeR(120, 380, 1, p.leaf) + treeR(1450, 400, .8, p.leaf);
    s += `<ellipse cx="800" cy="775" rx="680" ry="205" fill="#3d5a2b" opacity=".45"/><ellipse cx="800" cy="765" rx="660" ry="195" fill="${lg(p.stars ? ['#1c3550','#0d1f33'] : ['#8fd3ef','#3a90bf','#256f99'])}"/>`;
    s += `<ellipse cx="640" cy="660" rx="260" ry="26" fill="#fff" opacity=".25"/>`;
    for(let i=0;i<12;i++){ const x = 260 + r()*1080, y = 650 + r()*240; s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><ellipse rx="46" ry="16" fill="#2e7d32"/><path d="M0 0 L46 -4 L40 8Z" fill="${lg(p.sky)}"/>${i%3 ? '' : '<circle cy="-8" r="10" fill="#f8bbd0"/>'}</g>`; }
    s += reedsR(150, 760, 1.2) + reedsR(1460, 740, 1.1) + reedsR(1250, 960, .9);
    s += rockR(330, 975, .8);
    s += grass(r, 130, 480, 600, grassCols(p)) + grass(r, 60, 930, 1000, grassCols(p)) + tint(p);
    let a = clouds(p, r, 3, 60, 200);
    for(let i=0;i<8;i++) a += `<ellipse class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s" cx="${(300 + r()*1000).toFixed(0)}" cy="${(660 + r()*220).toFixed(0)}" rx="40" ry="8" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>`;
    return {bg: s, anim: a};
  }),

  /* ---------------- Pique-nique ---------------- */
  piquenique: (p = PAL.day) => build(() => { const r = rng(109);
    let s = landscape(p, r, 480);
    s += treeR(1380, 360, 1.15, p.leaf) + treeR(170, 420, .8, p.leaf) + treeR(700, 400, .4, p.leaf);
    s += grass(r, 160, 490, 995, grassCols(p));
    const A = [380,640], B = [1220,640], C = [1380,910], D = [220,910];
    s += `<polygon points="${A} ${B} ${C} ${D}" fill="#000" opacity=".15" transform="translate(0 14)"/><polygon points="${A} ${B} ${C} ${D}" fill="#fafafa"/>`;
    const L = (u, v) => { const tx = A[0] + (B[0]-A[0])*u, bx = D[0] + (C[0]-D[0])*u; return [tx + (bx - tx)*v, 640 + 270*v]; };
    for(let i=0;i<8;i++) for(let j=0;j<6;j++){ if((i+j)%2) continue;
      const q = [L(i/8,j/6), L((i+1)/8,j/6), L((i+1)/8,(j+1)/6), L(i/8,(j+1)/6)].map(c => c.map(n => n.toFixed(0)).join(',')).join(' ');
      s += `<polygon points="${q}" fill="#e53935" opacity=".85"/>`; }
    for(let i=0;i<20;i++) s += flowerR(r()*1600, 520 + r()*80, ['#fff','#ffeb3b','#f48fb1'][i%3], .6);
    s += tint(p);
    return {bg: s, anim: clouds(p, r)};
  }),

  /* ---------------- Désert ---------------- */
  desert: () => build(() => { const r = rng(113);
    const p = {sky:['#3f93d8','#9fd0f2','#fdf0d2'], far:['#e8c58c','#f0d3a0'], mid:['#e4b56f','#d09c52'], near:['#efc47c','#d69d50'], leaf:['#3e6b2a','#5c8f3a','#9bc46a'], sun:'day'};
    let s = sky(p, r);
    s += `<polygon points="980,540 1130,330 1280,540" fill="${lg(['#e9c88a','#b98d4f'],1,0)}"/><polygon points="1220,540 1320,400 1420,540" fill="${lg(['#e4c080','#b58a4d'],1,0)}"/>`;
    s += `<path d="${ridge(r, 520, 30, 260)}" fill="${lg(p.mid)}"/>`;
    s += `<path d="M0 640 Q300 560 700 620 T1600 600 V1000 H0Z" fill="${lg(p.near)}"/>`;
    for(let i=0;i<9;i++){ const y = 680 + i*36; s += `<path d="M${(r()*300).toFixed(0)} ${y} q300 -20 600 0 t600 0" stroke="#c98f45" stroke-width="3" fill="none" opacity=".35"/>`; }
    s += `<ellipse cx="380" cy="810" rx="190" ry="56" fill="#9b7a42" opacity=".5"/><ellipse cx="380" cy="800" rx="180" ry="50" fill="${lg(['#7fd0e6','#2f8fb3'])}"/>`;
    s += palmR(240, 790, .9) + palmR(560, 770, .75);
    s += cactusR(1120, 760, 1) + cactusR(1480, 690, .7) + cactusR(820, 640, .45);
    s += rockR(960, 930, .7, ['#d6b48a','#8d6a45']);
    return {bg: s, anim: ''};
  }),

  /* ---------------- Anniversaire ---------------- */
  anniversaire: () => build(() => { const r = rng(127);
    let s = room(['#e3f2fd','#bbdefb'], ['#d7a46d','#a87444'], {planks:true});
    for(let i=0;i<60;i++) s += `<circle cx="${(r()*1600).toFixed(0)}" cy="${(r()*590).toFixed(0)}" r="6" fill="${['#ffcdd2','#fff9c4','#c8e6c9'][i%3]}"/>`;
    s += windowR(130, 120, 300, 240);
    const fc = ['#e53935','#fdd835','#43a047','#1e88e5','#8e24aa','#fb8c00'];
    s += `<path d="M0 60 Q400 150 800 60 T1600 60" stroke="#795548" stroke-width="4" fill="none"/>`;
    for(let i=0;i<20;i++){ const x = 40 + i*80, y = 60 + Math.abs(Math.sin((x)/800*Math.PI))*90*(x < 800 ? 1 : 1); s += `<polygon points="${x-28},${y.toFixed(0)} ${x+28},${y.toFixed(0)} ${x},${(y+60).toFixed(0)}" fill="${fc[i%6]}"/>`; }
    const balloon = (x, y, c) => `<path d="M${x} ${y+70} q-20 80 10 170" stroke="#999" stroke-width="3" fill="none"/><ellipse cx="${x}" cy="${y}" rx="52" ry="64" fill="${rg('#ffffff', c, .35, .3, .7)}"/><polygon points="${x-8},${y+62} ${x+8},${y+62} ${x},${y+74}" fill="${c}"/>`;
    s += balloon(1480, 260, '#e53935') + balloon(1400, 210, '#fdd835') + balloon(1520, 170, '#1e88e5');
    s += shadow(800, 830, 470, 26) + `<path d="M360 600 H1240 L1270 760 H330Z" fill="${lg(['#ffffff','#e0e0e0'])}"/>`;
    for(let x = 340; x < 1270; x += 62) s += `<path d="M${x} 760 q31 30 62 0" fill="#f48fb1"/>`;
    s += `<path d="M400 790 V880 M1200 790 V880" stroke="#8d6e63" stroke-width="18"/><rect x="345" y="588" width="910" height="24" rx="10" fill="${lg(['#fff','#f3e5f5'])}"/>`;
    s += `<ellipse cx="1350" cy="910" rx="160" ry="40" fill="${rg('#ce93d8','#8e24aa',.5,.4,.8)}" opacity=".7"/>`;
    let a = '';
    for(let i=0;i<24;i++) a += `<rect class="flake" style="animation-delay:-${(r()*9).toFixed(2)}s;animation-duration:${(8+r()*6).toFixed(1)}s" x="${(r()*1600).toFixed(0)}" y="${(-r()*1000).toFixed(0)}" width="10" height="16" fill="${fc[i%6]}" opacity=".8"/>`;
    return {bg: s, anim: a};
  }),

  /* ---------------- Gare ---------------- */
  gare: () => build(() => { const r = rng(131); const p = PAL.day;
    let s = sky(p, r);
    s += `<rect y="130" width="1600" height="60" fill="${lg(['#8d1c1c','#5e1010'])}"/><polygon points="0,130 1600,130 1600,100 0,100" fill="#a52a2a"/>`;
    for(const x of [100,500,900,1300]) s += `<rect x="${x}" y="190" width="18" height="180" fill="#37474f"/>`;
    s += `<g transform="translate(800 250)"><circle r="46" fill="#fff" stroke="#37474f" stroke-width="10"/><path d="M0 0 V-30 M0 0 H22" stroke="#222" stroke-width="6" stroke-linecap="round"/></g><path d="M800 190 V204" stroke="#37474f" stroke-width="8"/>`;
    // train
    const coach = (x, c) => { let t = shadow(x+190, 590, 200, 10) + `<rect x="${x}" y="330" width="380" height="250" rx="22" fill="${lg(c)}"/><rect x="${x}" y="500" width="380" height="16" fill="#fff" opacity=".6"/>`;
      for(let k=0;k<3;k++) t += `<rect x="${x+25+k*120}" y="370" width="95" height="100" rx="12" fill="${lg(['#e3f2fd','#90caf9'])}" stroke="#fff" stroke-width="6"/>`;
      return t + `<circle cx="${x+70}" cy="585" r="26" fill="#263238"/><circle cx="${x+310}" cy="585" r="26" fill="#263238"/>`; };
    s += coach(10, ['#43a047','#2e7d32']) + coach(410, ['#1e88e5','#1565c0']) + coach(810, ['#fdd835','#f9a825']);
    s += shadow(1400, 590, 200, 10) + `<g><rect x="1210" y="380" width="360" height="200" rx="20" fill="${lg(['#e53935','#b71c1c'])}"/><rect x="1420" y="300" width="150" height="180" rx="14" fill="${lg(['#c62828','#8e1414'])}"/><rect x="1445" y="325" width="100" height="80" rx="10" fill="${lg(['#e3f2fd','#90caf9'])}" stroke="#fff" stroke-width="6"/><rect x="1250" y="320" width="60" height="70" fill="#37474f"/><circle cx="1290" cy="585" r="32" fill="#263238"/><circle cx="1500" cy="585" r="32" fill="#263238"/></g>`;
    s += `<rect y="600" width="1600" height="400" fill="${lg(['#bdbdbd','#9e9e9e','#8a8a8a'])}"/><rect y="600" width="1600" height="22" fill="#fdd835"/>`;
    for(let x = 0; x < 1600; x += 120) s += `<path d="M${x} 622 L${x - 80 + (x-800)*.3} 1000" stroke="#000" stroke-opacity=".08" stroke-width="3"/>`;
    for(const y of [700,800,920]) s += `<path d="M0 ${y} H1600" stroke="#000" stroke-opacity=".07" stroke-width="3"/>`;
    s += shadow(1300, 800, 140, 12) + `<g fill="${lg(['#8d6e63','#5d4037'])}"><rect x="1170" y="720" width="260" height="18" rx="5"/><rect x="1170" y="680" width="260" height="16" rx="5"/></g><path d="M1185 738 V800 M1415 738 V800" stroke="#333" stroke-width="8"/>`;
    let a = '';
    for(let i=0;i<6;i++) a += `<circle class="rise" style="animation-delay:-${(i*1.1).toFixed(1)}s" cx="${1280 + (i%3)*10}" cy="300" r="${30 + i*4}" fill="#eceff1" opacity=".7"/>`;
    return {bg: s, anim: a + clouds(p, r, 3, 30, 80)};
  }),

  /* ---------------- Dinosaures ---------------- */
  dinos: () => build(() => { const r = rng(137);
    const p = {sky:['#f0915a','#f8c88e','#fff1d6'], far:['#b7a38f','#cdb9a1'], mid:['#7da05a','#5e8a40'], near:['#6fa24a','#4d8030'], leaf:['#1f5a2a','#3f8a3a','#8fcf6a'], sun:'none'};
    let s = sky(p, r);
    s += `<polygon points="820,560 1080,170 1220,170 1520,560" fill="${lg(['#6d4c41','#4e342e','#3e2723'],1,0)}"/><ellipse cx="1150" cy="172" rx="72" ry="16" fill="#ff7043"/><path d="M1120 180 q-30 120 -60 200 q20 -40 50 -40 q-10 60 -30 120" stroke="${lg(['#ffab40','#e64a19'])}" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="1150" cy="160" r="90" fill="#ff7043" opacity=".35" filter="url(#glow)"/>`;
    s += `<path d="${ridge(r, 500, 30, 240)}" fill="${lg(p.far)}"/>`;
    s += `<path d="${ridge(r, 590, 16, 240)}" fill="${lg(p.near)}"/>`;
    s += `<ellipse cx="320" cy="810" rx="250" ry="70" fill="#2e4a22" opacity=".45"/><ellipse cx="320" cy="800" rx="240" ry="62" fill="${lg(['#6ec6c8','#2a8a8f'])}"/>`;
    const cycad = (x, y, k) => shadow(x, y, 80*k, 12*k) + `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-20" y="-260" width="40" height="260" rx="14" fill="${lg(['#8d6e63','#5d4037'],1,0)}"/>${[0,1,2,3,4,5,6,7].map(i => { const a = (-170 + i*23)*Math.PI/180; return `<path d="M0 -260 q${(Math.cos(a)*90).toFixed(0)} ${(Math.sin(a)*90-30).toFixed(0)} ${(Math.cos(a)*190).toFixed(0)} ${(Math.sin(a)*110+40).toFixed(0)}" stroke="${i%2 ? '#2e7d32' : '#558b2f'}" stroke-width="22" fill="none" stroke-linecap="round"/>`; }).join('')}</g>`;
    s += cycad(80, 700, 1.1) + cycad(1500, 720, 1.2) + cycad(720, 610, .6);
    s += fernR(560, 980, 1.2) + fernR(1040, 990, 1) + fernR(1300, 640, .7);
    s += rockR(880, 760, .9, ['#a1887f','#5d4037']);
    s += grass(r, 120, 600, 995, grassCols(p));
    let a = '';
    for(let i=0;i<7;i++) a += `<circle class="rise" style="animation-delay:-${(i*1).toFixed(1)}s;animation-duration:7s" cx="${1150 + (i%3-1)*25}" cy="140" r="${40 + i*5}" fill="#8d8d8d" opacity=".55"/>`;
    return {bg: s, anim: a};
  }),

  /* ---------------- Cirque ---------------- */
  cirque: () => build(() => { const r = rng(139);
    let s = `<rect width="1600" height="1000" fill="#7b1f1f"/>`;
    for(let i=0;i<16;i++){ const a0 = (i/16)*Math.PI, a1 = ((i+1)/16)*Math.PI; s += `<polygon points="800,-80 ${(800 - Math.cos(a0)*2200).toFixed(0)},${(-80 + Math.sin(a0)*1500).toFixed(0)} ${(800 - Math.cos(a1)*2200).toFixed(0)},${(-80 + Math.sin(a1)*1500).toFixed(0)}" fill="${i%2 ? '#d32f2f' : '#fff3e0'}"/>`; }
    s += `<rect width="1600" height="1000" fill="${lg(['rgba(0,0,0,0)','rgba(40,0,0,.35)'])}"/>`;
    s += `<path d="M560 0 V300 M720 0 V300" stroke="#e0c080" stroke-width="5"/><rect x="550" y="296" width="180" height="14" rx="7" fill="#795548"/>`;
    s += `<path d="M960 0 V240 M1100 0 V240" stroke="#e0c080" stroke-width="5"/><rect x="950" y="236" width="160" height="14" rx="7" fill="#795548"/>`;
    s += `<rect y="470" width="1600" height="200" fill="${lg(['#3b1d4f','#24123a'])}"/>`;
    for(let row=0; row<3; row++) for(let x = 20 + row*25; x < 1600; x += 50) s += `<circle cx="${x}" cy="${495 + row*55}" r="16" fill="${['#ffcc80','#a1887f','#ffe0b2','#8d6e63'][(x/50 + row)%4|0]}" opacity=".85"/><rect x="${x-18}" y="${510 + row*55}" width="36" height="34" rx="12" fill="${['#e53935','#1e88e5','#fdd835','#43a047','#8e24aa'][(x/50*3 + row)%5|0]}" opacity=".8"/>`;
    s += `<rect y="660" width="1600" height="340" fill="${lg(['#5d2a1a','#3b1a10'])}"/>`;
    s += `<ellipse cx="800" cy="850" rx="700" ry="160" fill="${lg(['#d32f2f','#8e1414'])}"/><ellipse cx="800" cy="845" rx="660" ry="138" fill="${rg('#f8e1a8','#d9b36a',.5,.45,.8)}"/>`;
    for(let i=0;i<20;i++){ const a = i/20*2*Math.PI; s += `<circle cx="${(800 + Math.cos(a)*680).toFixed(0)}" cy="${(850 + Math.sin(a)*150).toFixed(0)}" r="8" fill="#ffeb3b"/>`; }
    s += `<polygon points="250,0 330,0 640,870 380,870" fill="#fffde7" opacity=".1"/><polygon points="1270,0 1350,0 1220,870 960,870" fill="#fffde7" opacity=".1"/>`;
    let a = '';
    for(let i=0;i<14;i++) a += `<circle class="twinkle" style="animation-delay:-${(r()*2.4).toFixed(2)}s" cx="${(60 + i*112).toFixed(0)}" cy="455" r="9" fill="#fff59d" filter="url(#sf)"/>`;
    return {bg: s, anim: a};
  }),

  /* ---------------- Boulangerie ---------------- */
  boulangerie: () => build(() => { const r = rng(149);
    let s = room(['#fdeccf','#f3d9ab'], ['#c9a27a','#9c7652'], {tiles:'#e8d5bd'});
    for(let x = 0; x < 1600; x += 40) s += `<rect x="${x}" y="0" width="20" height="610" fill="#fff" opacity=".12"/>`;
    s += `<rect x="90" y="60" width="760" height="520" rx="10" fill="${lg(['#a1774f','#7a5634'])}" opacity=".5"/>`;
    s += shelfR(100, 200, 740) + shelfR(100, 340, 740) + shelfR(100, 480, 740);
    s += windowR(1020, 110, 440, 300);
    s += `<path d="M990 70 H1490 L1470 120 H1010Z" fill="#c62828"/>${[0,1,2,3,4,5,6,7,8,9].map(k => `<path d="M${1000+k*50} 70 L${1012+k*50} 120" stroke="#fff" stroke-width="14"/>`).join('')}`;
    s += `<g transform="translate(1240 470)"><rect x="-90" y="-24" width="180" height="48" rx="24" fill="${lg(['#ffe0b2','#ffb74d'])}"/><path d="M-60 0 h120" stroke="#8d4e1e" stroke-width="5" stroke-dasharray="18 12"/></g>`;
    // vitrine / comptoir
    s += shadow(800, 990, 820, 30, .3) + `<rect y="640" width="1600" height="360" fill="${lg(['#8d5a2b','#5c3a1c'])}"/><rect y="625" width="1600" height="24" rx="6" fill="${lg(['#f5e6d3','#d7c2a8'])}"/>`;
    s += `<rect x="20" y="660" width="1560" height="150" rx="10" fill="${lg(['#e3f2fd','#bbdefb'])}" opacity=".55"/><rect x="20" y="760" width="1560" height="16" fill="#fff" opacity=".7"/><polygon points="60,660 160,660 90,810 20,810" fill="#fff" opacity=".35"/>`;
    for(let x = 120; x < 1600; x += 220) s += `<rect x="${x}" y="860" width="140" height="100" rx="10" fill="#fff" opacity=".08"/>`;
    return {bg: s, anim: ''};
  }),
});

/* ---------- Nouvelles cachettes ---------- */
Object.assign(FRONT, {
  gift:     (x,y) => `<g transform="translate(${x} ${y})">${giftR(-90, 0, 180, 90, ['#ab47bc','#6a1b9a','#ffeb3b'])}</g>`,
  reeds:    (x,y) => `<g transform="translate(${x} ${y + 70})">${reedsR(0, 0, 1)}${reedsR(40, 10, .9)}</g>`,
  dune:     (x,y) => `<g transform="translate(${x} ${y})"><path d="M-130 75 Q-60 -10 0 0 Q70 5 130 75Z" fill="${lg(['#f4cf8c','#d39a4e'])}"/></g>`,
  suitcase: (x,y) => `<g transform="translate(${x} ${y})"><path d="M-35 0 v-20 h70 v20" stroke="#4e342e" stroke-width="10" fill="none"/><rect x="-100" y="0" width="200" height="95" rx="16" fill="${lg(['#ff8a65','#d84315'])}"/><path d="M-60 0 V95 M60 0 V95" stroke="#bf360c" stroke-width="8"/></g>`,
  stool:    (x,y) => `<g transform="translate(${x} ${y})"><path d="M-80 10 H80 L60 90 H-60Z" fill="${lg(['#1e88e5','#0d47a1'])}"/><ellipse cy="10" rx="80" ry="18" fill="${lg(['#ffeb3b','#f9a825'])}"/>${[-40,0,40].map(dx => `<polygon points="${dx-12},40 ${dx+12},40 ${dx},70" fill="#fff"/>`).join('')}</g>`,
});
