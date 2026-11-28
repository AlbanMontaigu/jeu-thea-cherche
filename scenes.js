/* =====================================================================
   TABLEAUX — 24 scènes, du plus facile au plus dur.
   zones : rectangles en % de la scène [x0, x1, y0, y1] (+ avoid)
   pool  : [emoji, zone]  ·  hides : [x%, y%, forme, zone] (cachettes)
   Difficulté par défaut selon lvl (voir LEVELS), surchargeable par scène.
   ===================================================================== */
const LEVELS = {
  1: {n:4, d:16, size:9,   hideTarget:.2},
  2: {n:5, d:20, size:8,   hideTarget:.45},
  3: {n:6, d:24, size:7.5, hideTarget:.6},
};
const P = (list, zone) => list.map(e => [e, zone]);

const FERME_POOL = [...P(['🐦','🐝','🎈','🦋'],'sky'), ...P(['🐄','🐖','🐑','🐓','🐴','🐥','🐕','🐇','🐐','🚜','🥚','🐈','🐁','🦃','🌻'],'ground'), ...P(['🦆','🐸','🦢'],'pond')];
const FERME_ZONES = {sky:{r:[[4,68,7,27]]}, ground:{r:[[4,96,64,94]], avoid:[[68,91,70,88],[86,99,56,72]]}, pond:{r:[[73,86,76,83]]}};
const FORET_ZONES = {up:{r:[[16,26,14,40],[80,90,14,38],[32,70,8,30]]}, ground:{r:[[4,96,64,95]]}};
const MER_ZONES = {water:{r:[[4,96,8,72]]}, bottom:{r:[[4,96,85,95]]}};
const MER_HIDES = [[14,90,'rock','bottom'],[52,92,'rock','bottom'],[86,89,'rock','bottom']];

const SCENES = [
  /* ---------------- niveau 1 ---------------- */
  {key:'ferme', icon:'🐄', lvl:1, decor:() => DECOR.ferme(PAL.day), pal:PAL.day,
   hides:[[30,83,'bush','ground'],[56,92,'bush','ground'],[94,90,'bush','ground']], zones:FERME_ZONES, pool:FERME_POOL},
  {key:'jardin', icon:'🌷', lvl:1, decor:() => DECOR.jardin(PAL.day), pal:PAL.day,
   hides:[[12,72,'bush','ground'],[64,92,'bush','ground'],[90,74,'bush','ground']],
   zones:{sky:{r:[[4,72,6,32]]}, tree:{r:[[76,90,13,31]]}, ground:{r:[[4,96,58,95]]}},
   pool:[...P(['🦋','🐝','🐞'],'sky'), ...P(['🐦','🐿️','🦉'],'tree'), ...P(['🌷','🌻','🐌','🐛','🍄','🐸','🍓','🐇','🦔','🐈','🐜','🧤','🪴','🥕'],'ground')]},
  {key:'mer', icon:'🐠', lvl:1, decor:() => DECOR.mer(false), hides:MER_HIDES, zones:MER_ZONES,
   pool:[...P(['🐠','🐟','🐡','🐙','🦑','🐬','🦈','🐢','🐳','🦭','🐋'],'water'), ...P(['🦀','🐚','🦞','⭐','🦐'],'bottom')]},
  {key:'plage', icon:'⛱️', lvl:1, decor:() => DECOR.plage(),
   hides:[[20,90,'towel','sand'],[86,90,'rock','sand']],
   zones:{sky:{r:[[4,70,6,32]]}, sea:{r:[[4,96,42,52]]}, sand:{r:[[4,96,63,95]], avoid:[[63,81,58,86],[33,58,82,97],[18,34,40,78]]}},
   pool:[...P(['🐦','🪁','🎈','🦅'],'sky'), ...P(['⛵','🐬','🚤','🦭','🏄','🐳'],'sea'), ...P(['🦀','🐚','🪣','🏐','🍦','🕶️','🩴','🐢','⭐','🧢','🍉','🦩'],'sand')]},
  {key:'parc', icon:'🛝', lvl:1, decor:() => DECOR.parc(PAL.day), pal:PAL.day,
   hides:[[28,90,'bush','ground'],[93,82,'bush','ground']],
   zones:{sky:{r:[[20,90,6,26]]}, ground:{r:[[4,96,66,95]], avoid:[[61,83,75,90],[20,42,40,72]]}, sand:{r:[[65,80,79,86]]}},
   pool:[...P(['🎈','🪁','🐦','🦋'],'sky'), ...P(['⚽','🛴','🚲','🐕','🧒','👶','🐿️','🦆','🍦','🛹','🏀','🐈'],'ground'), ...P(['🪣','🐚','🦖'],'sand')]},
  {key:'sdb', icon:'🛁', lvl:1, decor:() => DECOR.sdb(), hides:[[45,90,'towel','floor']],
   zones:{tub:{r:[[58,93,46,50]]}, shelf:{r:[[11,28,32,34]]}, floor:{r:[[4,54,72,95],[54,96,88,95]], avoid:[[14,26,55,72]]}},
   pool:[...P(['🦆','🧽','🐳','🚤','⛵'],'tub'), ...P(['🧴','🪥','🧼','🌸'],'shelf'), ...P(['🧺','🧦','🩴','🧸','🐸','🐈','👕','🦖','🧻'],'floor')]},
  {key:'ferme-soir', icon:'🌅', lvl:1, decor:() => DECOR.ferme(PAL.sunset), pal:PAL.sunset,
   hides:[[30,83,'bush','ground'],[56,92,'bush','ground'],[94,90,'bush','ground']], zones:FERME_ZONES, pool:FERME_POOL},
  {key:'savane', icon:'🦁', lvl:1, decor:() => DECOR.savane(), pal:{leaf:['#6b5a22','#8f7a33','#c9b25a']},
   hides:[[20,90,'bush','ground'],[48,82,'bush','ground'],[90,92,'bush','ground']],
   zones:{sky:{r:[[4,90,5,25]]}, ground:{r:[[4,96,62,95]], avoid:[[58,80,74,87]]}, water:{r:[[62,77,77,84]]}},
   pool:[...P(['🦅','🐦','🦜'],'sky'), ...P(['🦁','🐘','🦒','🦓','🦏','🐆','🐒','🐃','🐪','🐢','🐗'],'ground'), ...P(['🦛','🐊','🦩'],'water')]},

  /* ---------------- niveau 2 ---------------- */
  {key:'verger', icon:'🍎', lvl:2, all:'🍎', allZone:'canopy', count:6, decor:() => DECOR.verger(PAL.day), pal:PAL.day,
   hides:[[18,44,'leaves','canopy'],[52,36,'leaves','canopy'],[82,45,'leaves','canopy'],[30,90,'bush','ground']],
   zones:{canopy:{r:[[12,29,30,48],[41,59,22,43],[71,88,30,48]]}, sky:{r:[[4,96,4,15]]}, ground:{r:[[4,96,72,95]], avoid:[[58,70,77,91]]}},
   pool:[...P(['🍐','🍋','🍊','🍃','🐿️','🍑'],'canopy'), ...P(['🐦','🐝','🦋'],'sky'), ...P(['🐛','🌼','🐇','🍄','🦔','🍅','🐞'],'ground')]},
  {key:'cuisine', icon:'🧁', lvl:2, decor:() => DECOR.cuisine(), hides:[[26,82,'basket','table'],[70,88,'basket','table']],
   zones:{shelf1:{r:[[8,48,21,23]]}, shelf2:{r:[[8,48,38,40]]}, table:{r:[[4,96,70,94]]}},
   pool:[...P(['🍯','🫖','🥛','🧂','🥫'],'shelf1'), ...P(['🧀','🍞','🍪','🥣','🍵'],'shelf2'), ...P(['🧁','🍌','🍓','🍇','🥕','🥦','🥚','🍉','🍒','🥐','🍐','🥞','🧇','🍩','🥄'],'table')]},
  {key:'foret', icon:'🦊', lvl:2, decor:() => DECOR.foret(PAL.day), pal:PAL.day,
   hides:[[30,80,'bush','ground'],[62,92,'bush','ground'],[90,82,'bush','ground']], zones:FORET_ZONES,
   pool:[...P(['🦉','🐿️','🐦','🦋'],'up'), ...P(['🦊','🐻','🦔','🍄','🦌','🐗','🐇','🐺','🐌','🍂','🐸','🌰','🪵','🐞'],'ground')]},
  {key:'jardin-automne', icon:'🍂', lvl:2, decor:() => DECOR.jardin(PAL.autumn), pal:PAL.autumn,
   hides:[[12,72,'bush','ground'],[64,92,'bush','ground'],[90,74,'bush','ground']],
   zones:{sky:{r:[[4,72,6,32]]}, tree:{r:[[76,90,13,31]]}, ground:{r:[[4,96,58,95]]}},
   pool:[...P(['🐦','🦉','🐿️'],'tree'), ...P(['🍂','🍁','🌰','🎃','🍄','🦔','🐌','🐇','🧤','🧣','🥕','🐈','🍎','🦊'],'ground'), ...P(['🐝','🦋','🎈'],'sky')]},
  {key:'banquise', icon:'🐧', lvl:2, all:'🐧', allZone:'ice', count:6, decor:() => DECOR.banquise(),
   hides:[[45,78,'floe','ice'],[80,88,'floe','ice']],
   zones:{sky:{r:[[30,70,5,22]]}, sea:{r:[[4,96,50,55]]}, ice:{r:[[30,48,62,76],[3,12,66,76],[58,94,76,90]]}},
   pool:[...P(['🦭','🐻‍❄️','🐟','🧣','⛄','🎿','🐇'],'ice'), ...P(['🐋','🐳','🐬','🦈','🦑'],'sea'), ...P(['🐦','❄️'],'sky')]},
  {key:'jungle', icon:'🐒', lvl:2, decor:() => DECOR.jungle(), pal:{leaf:['#1f6e44','#2e8b57','#56b97a']},
   hides:[[25,78,'bush','ground'],[70,76,'bush','ground']],
   zones:{canopy:{r:[[4,96,6,38]]}, ground:{r:[[4,96,66,80]]}, river:{r:[[4,96,87,95]]}},
   pool:[...P(['🐒','🦜','🐍','🦥','🦋','🐸','🦇','🍌'],'canopy'), ...P(['🐅','🦍','🦎','🐞','🍍','🐘','🐆','🍄','🐜'],'ground'), ...P(['🐊','🐢','🐟','🦛'],'river')]},
  {key:'ville', icon:'🏙️', lvl:2, decor:() => DECOR.ville(), pal:PAL.day,
   hides:[[20,66,'bush','walk'],[80,66,'bush','walk']],
   zones:{win:{r:[[4,96,30,45]]}, walk:{r:[[4,96,61,67]]}, road:{r:[[4,96,73,88]]}},
   pool:[...P(['🐈','🐦','🪴','🎈','🧸','🌷'],'win'), ...P(['🐕','🛴','🚲','🧒','👵','🛍️','🐩','☂️','🍦'],'walk'), ...P(['🚗','🚌','🚕','🚒','🚓','🛵','🚑','🚜','🚐','🚛'],'road')]},
  {key:'marche', icon:'🧺', lvl:2, decor:() => DECOR.marche(),
   hides:[[25,86,'crate','ground'],[60,91,'crate','ground'],[90,83,'crate','ground']],
   zones:{stall:{r:[[5,26,47,49],[39,61,47,49],[74,96,47,49]]}, ground:{r:[[4,96,72,95]]}},
   pool:[...P(['🍎','🍐','🍊','🍋','🍇','🍓','🥕','🥦','🧀','🥖','🍞','🍉','🍅','🥑','🍌','🌽','🍆','🥔'],'stall'), ...P(['🐕','🐈','🛒','🧺','🐦','🧒','👵','🛍️'],'ground')]},

  /* ---------------- niveau 3 ---------------- */
  {key:'chambre', icon:'🧸', lvl:3, decor:() => DECOR.chambre(), hides:[[38,90,'cushion','floor'],[88,86,'cushion','floor']],
   zones:{shelf:{r:[[42,77,27,29]]}, bed:{r:[[69,94,46,49]]}, floor:{r:[[4,96,74,95]], avoid:[[2,19,62,86]]}},
   pool:[...P(['📚','🦖','🪀','🎨','🚂','⏰'],'shelf'), ...P(['🧸','🐈','🦄','🐇'],'bed'), ...P(['⚽','🎈','🧩','🖍️','🧦','🪁','🎺','🚗','🎁','🐶','👟','🥁'],'floor')]},
  {key:'espace', icon:'🚀', lvl:3, decor:() => DECOR.espace(), hides:[[22,94,'crater','surface'],[68,93,'crater','surface']],
   zones:{sky:{r:[[4,96,6,72]], avoid:[[64,96,2,44]]}, surface:{r:[[4,96,86,95]]}},
   pool:[...P(['🚀','🛸','🛰️','☄️','👽','👾','🌟','🌙','🌍','🪐'],'sky'), ...P(['👩‍🚀','🤖','👨‍🚀'],'surface')]},
  {key:'foret-nuit', icon:'🦉', lvl:3, decor:() => DECOR.foret(PAL.night), pal:PAL.night,
   hides:[[30,80,'bush','ground'],[62,92,'bush','ground'],[90,82,'bush','ground']], zones:FORET_ZONES,
   pool:[...P(['🦉','🦇','🐿️','🦋'],'up'), ...P(['🦊','🦔','🐺','🍄','🐇','🦌','🐻','🐌','🐸','🌰','🔦','⛺','🪵'],'ground')]},
  {key:'montagne', icon:'⛄', lvl:3, decor:() => DECOR.montagne(),
   hides:[[22,84,'floe','slope'],[55,92,'floe','slope'],[88,90,'floe','slope']],
   zones:{sky:{r:[[4,96,5,18]]}, slope:{r:[[4,96,66,95]]}},
   pool:[...P(['🐦','❄️','🦅'],'sky'), ...P(['⛄','🛷','🎿','🦌','🐇','🦊','🧣','🧤','⛸️','🐿️','🦉','🐻','🥕'],'slope')]},
  {key:'classe', icon:'🎒', lvl:3, decor:() => DECOR.classe(),
   zones:{desk:{r:[[10,27,57,59],[41,58,57,59],[72,89,57,59]]}, shelf:{r:[[70,94,19,21],[70,94,35,37]]}, ledge:{r:[[21,61,38,40]]}, floor:{r:[[4,96,82,95]]}},
   pool:[...P(['✏️','📒','🖍️','✂️','📏','🍎','🧮','🎨'],'desk'), ...P(['📚','🌍','🪴','🧸','🦕','⏰','🔬'],'shelf'), ...P(['🧽','📐'],'ledge'), ...P(['🎒','⚽','🐹','🧃','🎈'],'floor')]},
  {key:'mer-profonde', icon:'🐙', lvl:3, decor:() => DECOR.mer(true), hides:MER_HIDES, zones:MER_ZONES,
   pool:[...P(['🦑','🐙','🐡','🦈','🐋','🐟','🐠','🐢','🧜','⚓'],'water'), ...P(['🦀','🐚','🦞','🦐','💎','🗝️','👑'],'bottom')]},
  {key:'chateau', icon:'🏰', lvl:3, decor:() => DECOR.chateau(PAL.day), pal:PAL.day,
   hides:[[15,88,'bush','ground'],[50,92,'bush','ground'],[85,87,'bush','ground']],
   zones:{sky:{r:[[4,22,5,26],[78,96,5,26]]}, wall:{r:[[33,43,26,28],[57,67,26,28]]}, moat:{r:[[4,44,72,74],[56,96,72,74]]}, ground:{r:[[4,96,80,95]]}},
   pool:[...P(['🐉','🦅','🐦','🎈','🦇'],'sky'), ...P(['👑','🛡️','🏹','🗝️','🐈'],'wall'), ...P(['🦆','🐸','🐟','🦢'],'moat'), ...P(['🐴','🦄','🧚','🐇','⚔️','🍄','👸','🤴','🐕','🌹'],'ground')]},
  {key:'ciel', icon:'🎈', lvl:3, decor:() => DECOR.ciel(),
   zones:{sky:{r:[[4,96,5,84]]}},
   pool:P(['🎈','🪁','🦅','🐦','✈️','🚁','🛸','🦋','🐝','🪂','🦉','⭐','🌙','🐞','🕊️','🦜'],'sky')},
];
