/* =====================================================================
   TABLEAUX — 36 scènes, du plus facile au plus dur (12 ajoutées le 28/11 au soir).
   pals  : ambiances tirées au hasard pour les variantes (voir variant() dans index.html)
   zones : rectangles en % de la scène [x0, x1, y0, y1] (+ avoid)
   pool  : [emoji, zone]  ·  hides : [x%, y%, forme, zone] (cachettes)
   Difficulté par défaut selon lvl (voir LEVELS), surchargeable par scène.
   ===================================================================== */
const LEVELS = {
  1: {n:4, d:16, size:9,   hideTarget:.2,  det:28, detFront:.1},
  2: {n:5, d:20, size:8,   hideTarget:.45, det:40, detFront:.3},
  3: {n:6, d:24, size:7.5, hideTarget:.6,  det:52, detFront:.4},
};
const P = (list, zone) => list.map(e => [e, zone]);

const FERME_POOL = [...P(['🐦','🐝','🎈','🦋'],'sky'), ...P(['🐄','🐖','🐑','🐓','🐴','🐥','🐕','🐇','🐐','🚜','🥚','🐈','🐁','🦃','🌻'],'ground'), ...P(['🦆','🐸','🦢'],'pond')];
const FERME_ZONES = {sky:{r:[[4,68,7,27]]}, ground:{r:[[4,96,64,94]], avoid:[[68,91,70,88],[86,99,56,72]]}, pond:{r:[[73,86,76,83]]}};
const FORET_ZONES = {up:{r:[[16,26,14,40],[80,90,14,38],[32,70,8,30]]}, ground:{r:[[4,96,64,95]]}};
const MER_ZONES = {water:{r:[[4,96,8,72]]}, bottom:{r:[[4,96,85,95]]}};
const MER_HIDES = [[14,90,'rock','bottom'],[52,92,'rock','bottom'],[86,89,'rock','bottom']];

const SCENES = [
  /* ---------------- niveau 1 ---------------- */
  {key:'ferme', icon:'🐄', lvl:1, decor:p => DECOR.ferme(p), pal:PAL.day, pals:['day','sunset','autumn','snow'],
   hides:[[30,83,'bush','ground'],[56,92,'bush','ground'],[94,90,'bush','ground']], zones:FERME_ZONES, pool:FERME_POOL},
  {key:'jardin', icon:'🌷', lvl:1, decor:p => DECOR.jardin(p), pal:PAL.day, pals:['day','sunset','autumn'],
   hides:[[12,72,'bush','ground'],[64,92,'bush','ground'],[90,74,'bush','ground']],
   zones:{sky:{r:[[4,72,6,32]]}, tree:{r:[[76,90,13,31]]}, ground:{r:[[4,96,58,95]]}},
   pool:[...P(['🦋','🐝','🐞'],'sky'), ...P(['🐦','🐿️','🦉'],'tree'), ...P(['🌷','🌻','🐌','🐛','🍄','🐸','🍓','🐇','🦔','🐈','🐜','🧤','🪴','🥕'],'ground')]},
  {key:'mer', icon:'🐠', lvl:1, decor:() => DECOR.mer(false), hides:MER_HIDES, zones:MER_ZONES,
   pool:[...P(['🐠','🐟','🐡','🐙','🦑','🐬','🦈','🐢','🐳','🦭','🐋'],'water'), ...P(['🦀','🐚','🦞','⭐','🦐'],'bottom')]},
  {key:'plage', icon:'⛱️', lvl:1, decor:() => DECOR.plage(),
   hides:[[20,90,'towel','sand'],[86,90,'rock','sand']],
   zones:{sky:{r:[[4,70,6,32]]}, sea:{r:[[4,96,42,52]]}, sand:{r:[[4,96,63,95]], avoid:[[63,81,58,86],[33,58,82,97],[18,34,40,78]]}},
   pool:[...P(['🐦','🪁','🎈','🦅'],'sky'), ...P(['⛵','🐬','🚤','🦭','🏄','🐳'],'sea'), ...P(['🦀','🐚','🪣','🏐','🍦','🕶️','🩴','🐢','⭐','🧢','🍉','🦩'],'sand')]},
  {key:'parc', icon:'🛝', lvl:1, decor:p => DECOR.parc(p), pal:PAL.day, pals:['day','sunset','autumn','snow'],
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

  {key:'potager', icon:'🥕', lvl:1, decor:p => DECOR.potager(p), pal:PAL.day, pals:['day','sunset','autumn'],
   hides:[[28,80,'leaves','beds'],[60,67,'leaves','beds'],[45,95,'leaves','beds']],
   zones:{sky:{r:[[4,80,6,28]]}, fence:{r:[[4,78,44,46]]}, beds:{r:[[7,78,59,65],[7,78,72,78],[7,78,85,93]]}},
   pool:[...P(['🐦','🦋','🐝','🪁'],'sky'), ...P(['🐈','🧤','🪣','🐓'],'fence'), ...P(['🥕','🥬','🍅','🥒','🌽','🎃','🥔','🧅','🫑','🍓','🐌','🐛','🐞','🐇','🪱','🥦','🍆','🌻'],'beds')]},
  {key:'mare', icon:'🦆', lvl:1, decor:p => DECOR.mare(p), pal:PAL.day, pals:['day','sunset','autumn'],
   hides:[[20,80,'reeds','water'],[80,78,'reeds','water'],[52,90,'reeds','water']],
   zones:{sky:{r:[[14,84,6,30]]}, bank:{r:[[4,96,49,56]]}, water:{r:[[18,82,63,88]]}},
   pool:[...P(['🐦','🦋','🐝','🕊️'],'sky'), ...P(['🦆','🦢','🐸','🐟','🐢','🌸','🦫','🛶','🦦'],'water'), ...P(['🐌','🐇','🦔','🐞','🍄','🐈','🐕','🧺','🎣','🐿️','🦊','🐓'],'bank')]},
  {key:'piquenique', icon:'🧺', lvl:1, decor:p => DECOR.piquenique(p), pal:PAL.day, pals:['day','sunset','autumn'],
   hides:[[50,78,'basket','cloth'],[8,84,'bush','grass'],[93,93,'bush','grass']],
   zones:{sky:{r:[[14,76,6,28]]}, cloth:{r:[[26,76,67,88]]}, grass:{r:[[4,96,56,95]], avoid:[[20,82,62,92]]}},
   pool:[...P(['🐝','🦋','🐦','🎈'],'sky'), ...P(['🥪','🍉','🍎','🧃','🍌','🥐','🍓','🧁','🍇','🍪','🧀','🥨','🍰','🥤'],'cloth'), ...P(['🐜','🐞','🐕','🐿️','🌼','⚽','🐌','🦔','🧢','🐇'],'grass')]},
  {key:'noel', icon:'🎄', lvl:1, decor:() => DECOR.noel(),
   hides:[[45,86,'gift','floor'],[90,90,'gift','floor']],
   zones:{tree:{r:[[14,24,14,28],[11,27,34,44],[10,28,48,58]]}, shelf:{r:[[41,58,31,33],[67,96,31,33]]}, floor:{r:[[4,96,76,95]], avoid:[[0,36,70,80]]}},
   pool:[...P(['🔔','🍭','🎀','🍬','🐦','🍎'],'tree'), ...P(['🧦','🕯️','⏰','🍊','🎅','🦌'],'shelf'), ...P(['🎁','🧸','🚂','🐈','🥛','🍪','⛄','🪀','🧩','🐶','🎺','🥁','🛷','🧤'],'floor')]},

  /* ---------------- niveau 2 ---------------- */
  {key:'verger', icon:'🍎', lvl:2, all:'🍎', allZone:'canopy', count:6, decor:p => DECOR.verger(p), pal:PAL.day, pals:['day','sunset'],
   hides:[[18,44,'leaves','canopy'],[52,36,'leaves','canopy'],[82,45,'leaves','canopy'],[30,90,'bush','ground']],
   zones:{canopy:{r:[[12,29,30,48],[41,59,22,43],[71,88,30,48]]}, sky:{r:[[4,96,4,15]]}, ground:{r:[[4,96,72,95]], avoid:[[58,70,77,91]]}},
   pool:[...P(['🍐','🍋','🍊','🍃','🐿️','🍑'],'canopy'), ...P(['🐦','🐝','🦋'],'sky'), ...P(['🐛','🌼','🐇','🍄','🦔','🍅','🐞'],'ground')]},
  {key:'cuisine', icon:'🧁', lvl:2, decor:() => DECOR.cuisine(), hides:[[26,82,'basket','table'],[70,88,'basket','table']],
   zones:{shelf1:{r:[[8,48,21,23]]}, shelf2:{r:[[8,48,38,40]]}, table:{r:[[4,96,70,94]]}},
   pool:[...P(['🍯','🫖','🥛','🧂','🥫'],'shelf1'), ...P(['🧀','🍞','🍪','🥣','🍵'],'shelf2'), ...P(['🧁','🍌','🍓','🍇','🥕','🥦','🥚','🍉','🍒','🥐','🍐','🥞','🧇','🍩','🥄'],'table')]},
  {key:'foret', icon:'🦊', lvl:2, decor:p => DECOR.foret(p), pal:PAL.day, pals:['day','sunset','snow'],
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
  {key:'ville', icon:'🏙️', lvl:2, decor:() => DECOR.ville(), pal:PAL.day, zmax:{road:4},   // 4 véhicules : la route n'en tient pas plus à leur vraie taille
   hides:[[20,66,'bush','walk'],[80,66,'bush','walk']],
   zones:{win:{r:[[4,96,30,45]]}, walk:{r:[[4,96,61,67]]}, road:{r:[[4,96,73,88]]}},
   pool:[...P(['🐈','🐦','🪴','🎈','🧸','🌷'],'win'), ...P(['🐕','🛴','🚲','🧒','👵','🛍️','🐩','☂️','🍦'],'walk'), ...P(['🚗','🚌','🚕','🚒','🚓','🛵','🚑','🚜','🚐','🚛'],'road')]},
  {key:'marche', icon:'🧺', lvl:2, decor:() => DECOR.marche(),
   hides:[[25,86,'crate','ground'],[60,91,'crate','ground'],[90,83,'crate','ground']],
   zones:{stall:{r:[[5,26,47,49],[39,61,47,49],[74,96,47,49]]}, ground:{r:[[4,96,72,95]]}},
   pool:[...P(['🍎','🍐','🍊','🍋','🍇','🍓','🥕','🥦','🧀','🥖','🍞','🍉','🍅','🥑','🍌','🌽','🍆','🥔'],'stall'), ...P(['🐕','🐈','🛒','🧺','🐦','🧒','👵','🛍️'],'ground')]},

  {key:'ferme-neige', icon:'☃️', lvl:2, decor:() => DECOR.ferme(PAL.snow), pal:PAL.snow,
   hides:[[30,83,'bush','ground'],[56,92,'bush','ground'],[94,90,'bush','ground']], zones:FERME_ZONES, pool:FERME_POOL},
  {key:'foret-automne', icon:'🍁', lvl:2, decor:() => DECOR.foret(PAL.autumn), pal:PAL.autumn,
   hides:[[30,80,'bush','ground'],[62,92,'bush','ground'],[90,82,'bush','ground']], zones:FORET_ZONES,
   pool:[...P(['🦉','🐿️','🐦','🦋'],'up'), ...P(['🦊','🦔','🍄','🍁','🍂','🌰','🎃','🐇','🦌','🐗','🐌','🪵','🧺','🍎'],'ground')]},
  {key:'desert', icon:'🌵', lvl:2, decor:() => DECOR.desert(), pal:{leaf:['#a8743a','#d39a4e','#f4cf8c']},
   hides:[[60,88,'dune','ground'],[90,94,'dune','ground'],[30,94,'rock','ground']],
   zones:{sky:{r:[[4,80,5,30]]}, ground:{r:[[4,96,64,95]], avoid:[[8,40,70,86],[66,74,55,78],[88,96,52,72]]}, water:{r:[[16,31,78,82]]}},
   pool:[...P(['🦅','🐦','🎈','🪁'],'sky'), ...P(['🐪','🐫','🦎','🦂','🐍','🌵','🐢','🦊','🐁','🏺','🧭','🐞','👒','🕶️','🥥'],'ground'), ...P(['🦩','🐸','🐟'],'water')]},
  {key:'anniversaire', icon:'🎂', lvl:2, decor:() => DECOR.anniversaire(),
   hides:[[12,86,'gift','floor'],[90,84,'gift','floor']],
   zones:{wall:{r:[[30,84,22,46]]}, table:{r:[[24,76,55,57]]}, floor:{r:[[4,20,72,95],[80,96,72,95],[20,80,91,96]]}},
   pool:[...P(['🎈','🎉','🎊','🌟','🎀','🪅'],'wall'), ...P(['🎂','🧁','🍰','🥤','🍭','🍬','🍫','🍩','🍪','🍓'],'table'), ...P(['🎁','🧸','🐈','🐶','🎺','🥁','🪀','👑','🦄','🚗','🧩'],'floor')]},
  {key:'gare', icon:'🚂', lvl:2, decor:() => DECOR.gare(),
   hides:[[30,86,'suitcase','platform'],[60,92,'suitcase','platform']],
   zones:{sky:{r:[[4,46,21,31],[56,74,21,31]]}, win:{r:[10,410,810].flatMap(x => [0,1,2].map(k => [(x+48+k*120)/16, (x+98+k*120)/16, 40, 44])).concat([[91,96,35,38]])}, platform:{r:[[4,96,68,95]], avoid:[[72,90,66,82]]}},
   pool:[...P(['🎈','🕊️','✈️','🦋'],'sky'), ...P(['🐈','🐶','🧸','🐇','🐼'],'win'), ...P(['👧','👵','👴','🧳','🎒','☂️','🐕','🛴','🐦','🥐','📰','🎫','🐁','🧢','👟'],'platform')]},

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
   pool:[...P(['🦑','🐙','🐡','🦈','🐋','🐟','🐠','🐢','🧜'],'water'), ...P(['⚓','🦀','🐚','🦞','🦐','💎','🗝️','👑'],'bottom')]},
  {key:'chateau', icon:'🏰', lvl:3, decor:p => DECOR.chateau(p), pal:PAL.day, pals:['day','sunset','snow','night'],
   hides:[[15,88,'bush','ground'],[50,92,'bush','ground'],[85,87,'bush','ground']],
   zones:{sky:{r:[[4,22,5,26],[78,96,5,26]]}, wall:{r:[[33,43,26,28],[57,67,26,28]]}, moat:{r:[[4,44,72,74],[56,96,72,74]]}, ground:{r:[[4,96,80,95]]}},
   pool:[...P(['🐉','🦅','🐦','🎈','🦇'],'sky'), ...P(['👑','🛡️','🏹','🗝️','🐈'],'wall'), ...P(['🦆','🐸','🐟','🦢'],'moat'), ...P(['🐴','🦄','🧚','🐇','⚔️','🍄','👸','🤴','🐕','🌹'],'ground')]},
  {key:'ciel', icon:'🎈', lvl:3, decor:() => DECOR.ciel(),
   zones:{sky:{r:[[4,96,5,84]]}},
   pool:P(['🎈','🪁','🦅','🐦','✈️','🚁','🛸','🦋','🐝','🪂','🦉','🌟','🌙','🐞','🕊️','🦜'],'sky')},
  {key:'dinos', icon:'🦕', lvl:3, decor:() => DECOR.dinos(), pal:{leaf:['#1f5a2a','#3f8a3a','#8fcf6a']},
   hides:[[44,90,'bush','ground'],[82,93,'bush','ground'],[64,78,'rock','ground']],
   zones:{sky:{r:[[4,48,5,40]]}, ground:{r:[[4,96,62,95]], avoid:[[4,38,72,88],[90,99,40,74],[50,60,70,78]]}, lake:{r:[[10,30,78,82]]}},
   pool:[...P(['🦅','🦇','☄️','🐦'],'sky'), ...P(['🦕','🦖','🥚','🦴','🦎','🐢','🐌','🍄','🐞','🦂','🐜','🪲','🐍'],'ground'), ...P(['🐊','🐸','🐟','🐚'],'lake')]},
  {key:'cirque', icon:'🎪', lvl:3, decor:() => DECOR.cirque(),
   hides:[[30,84,'stool','ring'],[70,86,'stool','ring']],
   zones:{air:{r:[[6,94,6,40]]}, stands:{r:[[4,96,47,63]]}, ring:{r:[[16,84,78,92]]}},
   pool:[...P(['🎈','🤸','🦜','🌟','🎆'],'air'), ...P(['🍿','🧒','👧','👴','👵','🎩','🍭','🥨'],'stands'), ...P(['🤡','🐘','🦁','🐴','🐻','🦭','🐒','🐩','🛴','🎺','🥁','⚽','🐅'],'ring')]},
  {key:'boulangerie', icon:'🥐', lvl:3, decor:() => DECOR.boulangerie(),
   zones:{shelf:{r:[[8,50,17,19],[8,50,31,33],[8,50,45,47]]}, counter:{r:[[4,96,59,61]]}, vitrine:{r:[[4,96,68,78]]}},
   pool:[...P(['🥖','🍞','🥐','🥨','🥯','🥞','🍯','🧈','🥛'],'shelf'), ...P(['☕','🐈','🧺','🫖','🔔'],'counter'), ...P(['🧁','🍰','🎂','🍪','🍩','🥧','🍫','🍬','🧇','🍮','🍓','🍒','🍭'],'vitrine')]},
];

/* =====================================================================
   DÉTAILS DU DÉCOR (fouillis) — petits éléments propres à chaque tableau,
   semés dans les mêmes zones que les objets pour mieux les cacher.
   [emoji, zone] comme pool. Jamais un emoji du pool du tableau (contrôlé par
   tools/check.js), jamais d'emoji Unicode 15+ (carré vide sur vieille tablette).
   Nombre : det (+6 par palier), part devant les objets : detFront (LEVELS).
   Vraisemblance : rien de lourd dans le ciel ni en pleine eau ; DZONES = zones propres
   aux détails (branches, fond…), en % comme zones.
   ===================================================================== */
const D_FERME = [...P(['🪶','🍃'],'sky'), ...P(['🌾','🌿','🪨','🌼','🌱','🪵','🧺','🪣','🍂','🌸','🥕','🌽','🍀','🌾','🌿','🌼','🪨','🥬','🧤'],'ground'), ...P(['🪷','🌿','🍃'],'pond')];
const D_JARDIN = [...P(['🍃','🪶'],'sky'), ...P(['🍃','🍎','🪺','🌸'],'tree'), ...P(['🌼','🌸','🌱','🌿','🪨','🍀','🌹','🪣','🧺','🍂','🥬','🌼','🌿','🌹','🪵','🌱'],'ground')];
const D_FORET = [...P(['🍃','🍃'],'up'), ...P(['🪺','🍃','🪺'],'branch'), ...P(['🌿','🌱','🪨','🍀','🌾','🌲','🫐','🌼','🪶','🌿','🌱','🪨','🌾'],'ground')];
const D_MER = [...P(['🫧','🫧'],'water'), ...P(['🪨','🪸','🌿','🫧','🦪','🪸','🌿','🪨'],'bottom')];
const DETAILS = {
  'ferme': [...P(['🪶'],'sky'), ...P(['🌾','🌿','🪨','🌼','🌱','🪵','🧺','🪣','🥕','🌽','🍀','🥬','🧤','🌾','🌼','🪨','🍀'],'ground'), ...P(['🪷','🪷'],'pond')],
  'ferme-soir': D_FERME,
  'ferme-neige': [...P(['🪶','❄️'],'sky'), ...P(['🪨','🪵','❄️','🧺','🪣','🌾','🌲','🧣','🥕'],'ground'), ...P(['🧊','❄️'],'pond')],
  'jardin': D_JARDIN,
  'jardin-automne': [...P(['🍃','🪶'],'sky'), ...P(['🍃','🍐','🪺'],'tree'), ...P(['🌿','🪨','🪵','🧺','🪣','🌾','🍐','🌱','🥔'],'ground')],
  'mer': D_MER,
  'mer-profonde': [...P(['🫧','🫧'],'water'), ...P(['🪨','🪸','🌿','🫧','🦪','🪙','🦴'],'bottom')],
  'plage': [...P(['🪶','🍃'],'sky'), ...P(['🫧','🌊','🪸'],'sea'), ...P(['🪨','🦪','🪸','🌿','🥤','🩳','👙','🧴','🥥','🧃'],'sand')],
  'parc': [...P(['🍃','🪶'],'sky'), ...P(['🌼','🌿','🪨','🌷','🍂','🍀','🌱','🪵','🧃','🎾','🌼','🌿','🍂'],'ground'), ...P(['🪨','🌿','🍂','🪵'],'sand')],
  'sdb': [...P(['🫧'],'tub'), ...P(['🪒','🧷','💧','🫙'],'shelf'), ...P(['🫧','🩲','👚','🩳','🪣','🧹','🥿','💧'],'floor')],
  'savane': [...P(['🪶'],'sky'), ...P(['🌾','🌿','🪨','🌵','🪵','🦴','🍂','🌱','🌾','🌾','🪨','🌿'],'ground'), ...P(['🪷','🌿','🫧'],'water')],
  'potager': [...P(['🍃','🪶'],'sky'), ...P(['🌿','🍃','🪴','🌸'],'fence'), ...P(['🌱','🌿','🍃','🪨','🍀','🌼','🪵','🍂','🌾'],'beds')],
  'mare': [...P(['🍃','🪶'],'sky'), ...P(['🪷','🍃','🫧','🪷','🍂'],'water'), ...P(['🌿','🌾','🪨','🌼','🪵','🌱','🍀','🌾','🌿'],'bank')],
  'piquenique': [...P(['🍃','🪶'],'sky'), ...P(['🍴','🥄','🧂','🫐','🥕','🍒','🥒','🧻'],'cloth'), ...P(['🌿','🌸','🌱','🍀','🪨','🍂','🌾','🌷'],'grass')],
  'noel': [...P(['✨','❄️','🌟','💫'],'tree'), ...P(['🎄','🪵','📚','🫖','🌰','🥨'],'shelf'), ...P(['🧣','🧶','🪵','📦','🎲','✨'],'floor')],
  'verger': [...P(['🍂','🌸','🍎','🍏','🌸','🪺'],'canopy'), ...P(['🪶','🌸'],'sky'), ...P(['🍎','🍏','🌿','🍂','🧺','🪣','🪨','🌱','🍀','🪜'],'ground')],
  'cuisine': [...P(['🫙','🧈','🍶','🥤'],'shelf1'), ...P(['🫙','☕','🧃','🍽️'],'shelf2'), ...P(['🍴','🍋','🍊','🧅','🫐','🍅','🥒','🍏','🥜','🧈'],'table')],
  'foret': D_FORET,
  'foret-automne': [...P(['🍃','🍃'],'up'), ...P(['🪺','🍃'],'branch'), ...P(['🌿','🪨','🌾','🌲','🫐','🍐','🌱','🪶','🍀','🪨','🍐','🌾'],'ground')],
  'foret-nuit': [...P(['🍃','✨'],'up'), ...P(['🪺','🍃'],'branch'), ...P(['🌿','🪨','🍂','🌾','🌲','🫐','🍀','✨','🪶','🪨','🌿'],'ground')],
  'banquise': [...P(['🧊','🪨','🐾','🧤','🎣','🧊','🐾'],'ice'), ...P(['🧊','🫧','🌊'],'sea')],   // pas de plumes : le ciel en serait rempli
  'jungle': [...P(['🍃','🌺','🌺','🥥','🥭','🌸'],'canopy'), ...P(['🌿','🌺','🪨','🌱','🍂','🥭','🪵','🍀'],'ground'), ...P(['🪷','🫧','🍃','🌿'],'river')],
  'ville': [...P(['🌸','📚','🌻','🕯️','🌼'],'win'), ...P(['🗑️','🪧','🌿','🍂','🧃','📰'],'walk'), ...P(['🚧','🍂','💧'],'road')],
  'marche': [...P(['🍏','🍒','🥬','🧅','🫐','🥒','🍑','🍈','🥝','🫑','🥜'],'stall'), ...P(['📦','🪣','🍂','🥬','🍏','🌿','🧃','🪵'],'ground')],
  'desert': [...P(['🪶'],'sky'), ...P(['🪨','🌾','🦴','🐾','🪵','🌿','🥀','🐚'],'ground'), ...P(['🌿','🪷','🫧'],'water')],
  'anniversaire': [...P(['✨','💫','🎐'],'wall'), ...P(['🍴','🥄','🍒','🫐','🍇','🧃','🍌'],'table'), ...P(['🎲','🪁','🧶','📦','✨','🧦','🚂'],'floor')],
  'gare': [...P(['🪶'],'sky'), ...P(['📚','🌸','🧃','🍎'],'win'), ...P(['🗑️','🪧','🧃','🍂','🥤','🧣','📦','🌿','💼'],'platform')],
  'chambre': [...P(['🪴','🕯️','🎲','📕','🪆','🧮'],'shelf'), ...P(['🌙','🌟','🎀','💤'],'bed'), ...P(['🎲','🧶','🪆','📕','🧱','🛼','🎾','🧢','🩰'],'floor')],
  'espace': [...P(['✨','💫','🌑','🌕','🌠'],'sky'), ...P(['🪨','🌑','🔩','✨'],'surface')],
  'montagne': [...P(['🌲','🪨','🧊','🐾','🪵','🧶','🍂','🌲','🪨','🐾'],'slope')],
  'classe': [...P(['🖊️','📎','📕','📘','🖌️','🧷','🍐','📌'],'desk'), ...P(['📕','📘','🧩','🎲','🪀','🪆'],'shelf'), ...P(['📌','🧷','📎'],'ledge'), ...P(['🧩','📦','🧢','🧦','🎲','🪀'],'floor')],
  'chateau': [...P(['🪶','🍃'],'sky'), ...P(['🚩','🕯️','🪨','🚩'],'wall'), ...P(['🪷','🌿','🫧','🍃'],'moat'), ...P(['🌷','🌿','🪨','🌼','🍂','🪵','🌱','🍀'],'ground')],
  'ciel': P(['☁️','✨','💫','🍃','🪶','☁️'],'sky'),
  'dinos': [...P(['🪶'],'sky'), ...P(['🌿','🪨','🌴','🌱','🍂','🪵','🌾','🐾','🌿','🪨','🌱'],'ground'), ...P(['🪷','🫧','🌿'],'lake')],
  'cirque': [...P(['✨','🎊','🎉','💫'],'air'), ...P(['🧃','🧢','🍬','🥤','🎟️','🍦'],'stands'), ...P(['🪀','🎀','🎯','✨'],'ring')],
  'boulangerie': [...P(['🫓','🥮','🫙','🧂','🥜'],'shelf'), ...P(['🪙','🧾','🌸','🥄','🍋'],'counter'), ...P(['🫐','🍋','🍑','🥝','🍡','🍨','🥠','🍊'],'vitrine')],
};
/* Zones propres aux détails (en plus des zones des objets) : là où un nid ou une feuille tient vraiment. */
const FORET_DZ = {branch:{r:[[14,25,16,28],[80,89,17,37]]}};
const DZONES = {'foret': FORET_DZ, 'foret-automne': FORET_DZ, 'foret-nuit': FORET_DZ};

/* Tableaux PEINTS (Gemini, 29-30/11/2026, CLAUDE.md « Tableaux peints ») : un tableau qui a son art/<clé>/paint.json
   (rassemblé dans sprites.js, PAINT) remplace son décor SVG par deux images (paysage / portrait, recadrées sans
   déformation) ; zones et cachettes viennent du paint.json (en % de l'image), objets, détails et cachettes sont des
   autocollants peints communs (art/spr, SPR). Pas d'ambiances : le fond est une image. Le décor SVG reste le repli
   (et sert aux contrôles hors navigateur). Un paint.json peut corriger quelques tailles (« k ») pour son tableau :
   jouets de la salle de bain ou de la chambre (baleine, bateaux, voiture), figurines, avion lointain, dinosaures. */
/* Teinte des autocollants (filtre CSS) : les objets prennent la lumière du tableau au lieu de ressortir comme
   collés dessus (Alban, 06/12/2026). Objet trouvé (envol, case) : vraies couleurs. Défaut : plein jour. */
const TEINTE = {
  jour:    'saturate(.8) contrast(.9) brightness(.98) sepia(.08)',
  dore:    'saturate(.8) contrast(.9) brightness(.96) sepia(.25)',   // soir, automne, désert, savane
  froid:   'saturate(.72) contrast(.88) brightness(.95)',            // neige, glace, montagne
  nuit:    'saturate(.68) contrast(.86) brightness(.84)',            // nuit, espace
  eau:     'saturate(.7) contrast(.85) brightness(.9)',              // sous la mer
  dedans:  'saturate(.75) contrast(.88) brightness(1) sepia(.12)',   // intérieurs
};
const TEINTES = {
  'ferme-soir': 'dore', 'jardin-automne': 'dore', 'foret-automne': 'dore', desert: 'dore', savane: 'dore', verger: 'dore',
  banquise: 'froid', 'ferme-neige': 'froid', noel: 'froid', montagne: 'froid',
  'foret-nuit': 'nuit', espace: 'nuit',
  mer: 'eau', 'mer-profonde': 'eau',
  sdb: 'dedans', cuisine: 'dedans', anniversaire: 'dedans', chambre: 'dedans', classe: 'dedans', boulangerie: 'dedans', cirque: 'dedans',
};
SCENES.forEach(s => {
  const p = typeof PAINT !== 'undefined' && PAINT[s.key];
  if(!p) return;
  s.paint = Object.assign({dir: 'art/' + s.key, spr: SPR, front: SPRFRONT, minTap: 7.5, teinte: TEINTE[TEINTES[s.key] || 'jour']},
    p, {k: Object.assign({}, SPRK, p.k)});
  // zones déduites des supports (rectangles englobants, en % de l'image) : variante « trouve tous les … », contrôles
  for(const o of ['l', 'p']) if(p[o] && p[o].sup){
    const zs = {};
    for(const q of p[o].sup){
      const pts = q.l || q.p || [[q.r[0], q.r[2]], [q.r[1], q.r[3]]], xs = pts.map(a => a[0]), ys = pts.map(a => a[1]);
      const r = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys) + (q.l ? 1 : 0)];
      for(const z of q.z || []) (zs[z] = zs[z] || {r: []}).r.push(r);
    }
    p[o].zones = zs;
  }
  s.zones = p.l.zones; s.hides = p.l.hides; delete s.pals;
});
