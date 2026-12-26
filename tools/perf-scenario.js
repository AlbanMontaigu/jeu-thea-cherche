// Scénario de mesure pour ../jeux-thea/tools/perf-check.js (FRAMEWORK § 17) :
//   node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30
// accueil au repos → départ de la ferme (tableau peint) → repos en jeu → mauvaise tape + 2 objets trouvés
// → aide 👆 (voile + main) → le reste trouvé et la fête (confetti).
// Point de tape : un point de l'objet que le doigt atteint vraiment (comme play-check).
const cible = () => {
  const pt = el => { const r = el.getBoundingClientRect();
    for (const fy of [.5, .3, .7]) for (const fx of [.5, .3, .7]) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy, hit = document.elementFromPoint(x, y);
      if (hit && hit.closest('.item') === el) return { x, y };
    } return null; };
  const idx = slots.findIndex(s => !s.reserved);
  const it = S.all ? items.find(x => x.t && !x.found) : items.find(x => x.t && x.k === idx && !x.found);
  return it ? pt(it.el) : null;
};
const leurre = () => { const it = items.find(x => !x.t); if (!it) return null;
  const r = it.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
module.exports = {
  hash: '',
  phases: [
    { name: 'accueil', ms: 4000, rest: true },
    { name: 'depart', ms: 3000, run: async (page, h) => { await h.tapEl('.card:not(.dice)'); } },   // 1re carte = 🎲 (tableau au hasard)
    { name: 'repos', ms: 5000, rest: true },
    { name: 'jeu', run: async (page, h) => {
      await h.tapEl(leurre); await h.wait(1000);
      for (let i = 0; i < 2; i++) { await h.tapEl(cible); await h.wait(1500); } } },
    { name: 'aide', ms: 4000, run: async (page, h) => { await h.tapEl('.tk-help'); } },
    { name: 'fete', ms: 4000, run: async (page, h) => {
      for (let i = 0; i < 8; i++) { if (!(await h.tapEl(cible))) break; await h.wait(1200); } } },
  ],
};
