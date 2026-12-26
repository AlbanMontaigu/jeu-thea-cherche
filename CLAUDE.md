# Cherche et trouve — jeu de Théa

https://thea.montaigu.org/cherche/ — retrouver des objets cachés dans un tableau. 36 tableaux, 3 niveaux, variantes à chaque partie. Détail du jeu : `README.md`.

Migré sur le framework le 29/11/2026 (GSAP 3.15.1 + MotionPathPlugin + canvas-confetti, plus aucun moteur fait main).

## Fichiers (où chercher)

- `game.js` : **le moteur** — variantes (`variant`, `setup`), placement (tableaux peints : `supGeom`, `placeOn`, `arrangePaint` ; repli SVG : `place` ; `touchable`), partie (`play`), gigotement (`wiggle`), envol vers la case (`flyTo`, MotionPath), aide sur le bouton 👆 du kit (`aide`, `armHints`, `hint`), fête (`win`, `dance`, `party`), sons synthétisés `AudioContext` (gardés, FRAMEWORK § 7).
- `scenes.js` : **contenu** — les tableaux (zones, objets, cachettes), `LEVELS` et `DETAILS` (fouillis du décor par tableau). Données seulement.
- `decor.js`, `decor2.js` : **dessins** SVG des décors (`DECOR`) et premiers plans (`FRONT`). Gros fichiers : `grep -n`, jamais lus en entier.
- `style.css` : mise en page et décor (CSS = décor seulement).
- `index.html` : la page, charge les scripts dans l'ordre (FRAMEWORK § 5).
- `vendor/` : gsap, MotionPathPlugin (3.15.1), confetti (1.9.4). Jamais ouvert.
- `thea-kit.js` : copie du kit commun, ne pas modifier ici. Les boutons sont rangés dans la barre du jeu via `TheaKit.dock()`.
- `art/<tableau>/` : **tableaux peints** (Gemini) — `bg-l.webp` / `bg-p.webp` (fond paysage 21:9 / portrait 2:3), `thumb.webp` (miniature du menu), `paint.json` (zones et cachettes en % de l'image, par orientation ; `k` facultatif : tailles propres au tableau, ex. jouets de la salle de bain). `art/spr/` : bibliothèque commune des autocollants (objets, détails, cachettes), catalogue `tools/sprites.tsv`, génération `tools/sprites.py js` qui écrit `sprites.js` (SPR, SPRK, SPRFRONT, SPRPOSE) et `art/paint.js` (SPRB : boîtes opaques ; PAINT : supports des tableaux), appelé par `index.html` avec `?v=<empreinte>` mise à jour par le script : ces données voyagent avec les images (ADD depuis GitHub), le Dockerfile embarqué n'a plus la place (25/12/2026). Les 36 tableaux sont peints depuis le 30/11/2026 (le décor SVG reste le repli et sert à `check.js`).
- `art-src/` (gitignoré) : planches et consignes Gemini d'origine. `tools/gemini-img.py` (génération, clé dans `~/.openclaw/secrets/`, réponse coupée par le proxy du sandbox → hors sandbox), `tools/cutout.py` (détourage d'une planche en autocollants).
- `tools/` : les tests (dont `support-check.js`), `shot.js` (captures à hasard figé : `node tools/shot.js /tmp/x [--sup] [--seed N] [--jpg] 1280x800:ferme 800x1280:ferme`), `grid.py` (fond + grille en % + supports, pour mesurer). `docs/FRAMEWORK.md` : copie synchronisée du framework.

## Règles du moteur

- Tableaux peints : voir la section dédiée ci-dessous (règles d'Alban + recette).
- Un écran = une portée GSAP : `enter()` (appelé par `menu()` et `play()`) annule tout ce que l'écran précédent avait lancé (envol, indice, danse, attentes). Ce qui naît d'une tape passe par `within(fn)`. Attente : `gsap.delayedCall`, jamais `setTimeout`.
- La pose de repos d'un objet (centrage, penché, miroir) est posée par `gsap.set` et retenue dans `it.rot` / `it.mir` : toute animation d'un objet y revient. Pas de `translate`/`rotate`/`scale` CSS sur `.item`, pas d'animation CSS sur un élément animé par GSAP (FRAMEWORK § 6.9).
- Un objet à trouver n'est jamais entièrement recouvert : après placement, `touchable()` le fait passer devant si aucun doigt ne l'atteint (arrivait 7 fois sur 320 en portrait téléphone, palier max).
- Fouillis (`decorate`) : placement vraisemblable (droits sauf `LOOSE`, perspective dans les zones hautes, agglutinés au pied des voisins, `DZONES` pour les zones propres aux détails, en miroir via `setup`). Puis : éléments `.deco` non comptés comme objets, derrière les `.item` ; les `.deco.front` (part `detFront`) sont petits, à distance du centre de chaque objet, et `pointer-events: none` (n'empêchent ni les tapes ni `touchable()`). Chaque zone est plafonnée à sa place réelle en pixels (`room`), pour que les zones fines restent lisibles en portrait. Un emoji de `DETAILS` ne doit jamais être dans le `pool` du tableau.
- Performance (11/12/2026) : l'ombre douce et la lueur de l'envol sont posées sur l'`<img>` (divisées par `--k`), jamais en `filter` sur `.item`/`.deco`/`.flyer` que GSAP déplace (flou recalculé à chaque image sur le Mali) ; `.flyer` et `#halo` en `will-change: transform`.
- Aide : seulement sur le bouton 👆 (kit, `#act` = même place que ▶️). 10 s sans trouver → seul le bouton bouge ; une tape → voile serré près de l'objet. Mauvaise touche = l'objet gigote, jamais d'échec.

## Tableaux peints (Gemini) — règles d'Alban et recette

Validé par Alban le 29/11/2026 sur la ferme (n° 0) : « très détaillé comme un vrai cherche et trouve ». Les 35 autres ont suivi la même recette le 30/11/2026 (à valider par Alban sur la tablette).

### Règles (Alban, non négociables)
- **Fond très détaillé**, rempli bord à bord de petites choses comme une page de vrai livre cherche-et-trouve ; seul le ciel reste dégagé. Fond **statique** (image) : pas d'ambiances (`pals`), pas d'animation.
- **Paysage ET portrait** : une image par orientation (`bg-l` 21:9, `bg-p` 2:3, portrait **repeint** avec le paysage en référence, pas un recadrage). Jamais étirée (`object-fit: cover`). Tourner la tablette en pleine partie change d'image et replace ce qui reste à trouver, sans rien perdre.
- **Rien de ce qu'on cherche n'est peint dans le fond** (ni animal, ni personne, ni objet du `pool`) : Théa taperait un dessin qui ne réagit pas. Niches, poulaillers, clapiers peints vides.
- **Objets = autocollants peints dans le même style** que le fond (pas d'emoji sur un tableau peint), détails du fouillis et cachettes compris. Chaque emoji du `pool` et de `DETAILS` a son image (`check.js` le vérifie).
- **Même dynamique qu'avant** : tirage, cachettes, fouillis, gigotement, envol vers la case, indices, paliers, miroir.
- **Une cible n'est pas plus grosse que les autres** : elle ne doit jamais se repérer à sa taille (ni taille pleine « facile », ni pour l'objet caché).
- **Ça se fond dans le décor, logiquement et naturellement, tout en restant cliquable** :
  - échelle naturelle (Alban 25/12/2026 : « cohérent en taille, proportion ») : taille vue = échelle `s` du support à cet endroit (taille d'un adulte, calée sur le décor peint voisin, perspective comprise) × taille relative (`SPRK` de `tools/sprites.tsv`, adulte ≈ 1, revue : ours > biche > renard > hérisson > coccinelle ; `paint.k` pour un tableau : jouets) × 0,9–1,1. Place refusée si l'objet y ferait < 3 vmin (`MINV`, il va plus devant) ou > 22 vmin (`MAXV`, plus au fond) : à profondeur égale l'ordre des tailles est toujours celui de la vie ;
  - **teinte du tableau** : `paint.teinte` (filtre CSS, `TEINTE`/`TEINTES` dans `scenes.js`, défaut « jour ») posé en `--teinte` sur `#scene` pour objets, fouillis et cachettes ; ombre douce (`rgba(50,30,10,.22)`), jamais de halo sombre. L'objet trouvé (`.flyer`, case) garde ses vraies couleurs ;
  - rangés du fond vers l'avant (ce qui est devant cache ce qui est derrière) ;
  - debout (± 3°), seul ce qui vole penche ; tournés à gauche ou à droite au hasard ;
  - **rien ne flotte** (Alban 25/12/2026 : « pas d'écureuil qui flotte en l'air ») : tout est posé sur un **support** peint (voir « Supports » ci-dessous) par le bas réel de son autocollant ; seul ce qui vole (`fly` dans `sprites.tsv`) va en l'air ; cachettes et fouillis suivent les mêmes règles (buisson sur l'herbe pas sur la route, nid sur une branche) ;
  - **cliquable** : la boîte de l'objet (zone de tape) ne descend jamais sous `paint.minTap` (7,5 vmin de police ≈ 12 vmin de cible, FRAMEWORK § 3) ; seule l'image y est réduite (`--k` sur l'`<img>`, jamais de transform CSS sur `.item`).
- Aucun objet coupé par le bord : la partie vue reste dans la scène, la zone de tape aussi pour l'essentiel ; un support hors du recadrage n'est pas utilisé.

### Moteur (game.js)
- `paint` dans la scène (posé en fin de `scenes.js` depuis `PAINT[clé]` = `art/<clé>/paint.json`) : `dir`, `l`/`p` (`w`, `h`, `sup`, `hides` **en % de l'image**), `front` (forme de cachette → image), `spr` (emoji → image), `k` (taille relative), `g` (facteur global facultatif), `minTap`. `zones` de chaque orientation = rectangles englobants des supports, déduits dans `scenes.js` (variante « trouve tous les … », `check.js`).
- `supGeom` (dans `geom`, à chaque `resize`) : supports en px de la scène (recadrage cover, miroir). `arrangePaint` : cachettes, objets restants, puis `decoratePaint` (fouillis). `placeOn` : tire un support compatible (`supsFor` : zone, `fly`/`hang`, `kmax`) au prorata de sa place visible, un point dessus (ou au pied d'un voisin), la taille vue, l'ancrage (`metrics` + `anchorAt`, boîte opaque `SPRB`), refuse hors cadre / emprise hors du support / trop petit ou trop grand, garde la place la plus libre. Rangés du fond vers l'avant par leur point d'appui. `glyph` : emoji ou `<img>`.

### Supports (`paint.json`, `sup`, par orientation, en % de l'image ; 25/12/2026)
- `t` : `g` sol ou plateau vu en perspective (polygone `p` ou rectangle `r`, exclusions `no` en rectangles ou polygones : ruisseau, route, banc ; les deux pieds dedans), `line` dessus d'une branche, étagère, rebord, toit, clôture (polyligne `l`), `air` (seul ce qui vole ; `free: true` = sans pesanteur, l'espace), `water` (sous l'eau, ancré au centre), `float` (surface, ligne de flottaison).
- `z` : zones du `pool` / de `DETAILS` acceptées ; `kmax` : taille relative maxi (branche fine .3, étagère .4) ; `s` : taille d'un adulte en % de la hauteur de l'image, nombre ou `[[y, s], …]` (perspective).
- `hides` : `[x, y, forme, zone]`, y = **pied** de la cachette, sur un `g` de sa zone ; l'objet caché se tient juste derrière, le buisson fait 60 % de sa hauteur (seul ce qui en dépasse s'y cache).
- Pose par autocollant : 5e colonne de `tools/sprites.tsv` (`fly`, `hang`, `swim`, `float`) → `SPRPOSE` ; boîte opaque calculée → `SPRB` (`python3 tools/sprites.py js`).
- Images servies hors Dockerfile : `deploy.py` les ajoute par `ADD` depuis GitHub (dépôt public) au commit HEAD, somme sha256 → **committer ET pousser `art/` avant `deploy.py`** (il refuse sinon).

### Recette d'un nouveau tableau peint
1. Consignes dans `art-src/<tableau>/` (gitignoré ; modèle : `art-src/ferme/*.txt`). Fond : bandes horizontales (ciel ~15–20 %, décor au milieu, premier plan très chargé), place de la mare / zone spéciale en %, éléments importants loin des bords, **liste explicite de ce qui est interdit** (tous les objets du pool).
2. `python3 tools/gemini-img.py OUT.png --ratio 21:9 < bg-l.txt`, puis portrait `--ratio 2:3 --ref bg-l.png`. **Hors sandbox** : le proxy du sandbox coupe la réponse (~13 Mo) → `IncompleteRead`. Regarder l'image : refaire si un animal s'y est glissé ou si c'est trop aéré.
3. Planches d'autocollants : grille 4×3 (ou 4×4), fond **blanc uni**, ordre imposé, « **NO white sticker border, NO die-cut outline** » (sinon liseré blanc qui fait « collé »), contour brun continu, sujets bien séparés. Puis `python3 tools/cutout.py planche.png 4 3 /tmp/x noms… [--holes panier,seau]` (`--holes` vide l'intérieur des anses ; jamais pour un œuf ou un cygne). Contrôler le détourage sur fond vert.
4. Fonds en webp (`bg-l` 2560 px, `bg-p` 1600 px, q80 ≈ 0,5 Mo chacun) + autocollants dans `art/<tableau>/`.
5. Supports et cachettes **en % de l'image**, mesurés en regardant chaque fond (`python3 tools/grid.py <tableau> l|p [--zoom x0,x1,y0,y1]` : grille graduée + supports dessinés) : sols (polygones, exclusions), branches / étagères / rebords (lignes, `kmax`), air, eau ; échelle `s` calée sur un élément peint de taille connue (porte, banc, clôture, bocal). Taille relative de chaque nouvel autocollant (et sa pose) dans `sprites.tsv`, `DETAILS` du tableau limité aux détails qui ont une image. `python3 tools/sprites.py js`.
6. Tests : `check.js`, `support-check.js --only <tableau>`, `play-check.js --only N`, `layout-check.js`, puis **captures** (`node tools/shot.js DOSSIER --sup 1280x800:<tableau>:3 800x1280:<tableau>:3` : supports et points d'appui dessinés ; puis sans `--sup`) tablette paysage / portrait / téléphone et rotation en pleine partie (le rendu se juge à l'œil). Envoyer les captures à Alban avant de passer au tableau suivant.

## Tester (obligatoire avant mise en ligne)

- Ouvrir un tableau précis : `index.html#s=N` (0 à 35) ; forcer une variante : `#s=N&f=1&p=snow&t=2&r=5&a=1` (miroir, ambiance, palier, tirage, mode série).
- `node tools/check.js 2>&1 | tail -3` : cohérence du contenu (sans navigateur), format des supports, cachettes posées sur un sol de leur zone.
- `node tools/support-check.js [--only foret] [--full] 2>&1 | tail -20` : vraisemblance du placement (chaque objet et détail sur un support compatible, rien qui ne vole en l'air, ordre des tailles à profondeur égale), 3 tirages × paysage + portrait ; `(borné:…)` = objets sans place à leur taille vraie. ~1 min pour tout.
- `node tools/play-check.js [--only 0,5] 2>&1 | tail -20` : partie complète au doigt, 36 tableaux × 3 réglages × 2 écrans (mauvaise tape, bonnes tapes, ▶️, étoile, indice, changement d'écran en plein vol). ~4 min.
- `node tools/layout-check.js 2>&1 | tail -20` : 7 tailles d'écran, 36 tableaux, aucun bouton du kit hors de la barre, rien ne se chevauche.
- `node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30` : fluidité sur la tablette (scénario `tools/perf-scenario.js` : accueil, départ, repos, jeu, aide 👆, fête ; FRAMEWORK § 17).
- Les deux derniers peuvent tourner en parallèle. Vérifiés par mutation le 29/11 (gigotement, ▶️, étoile, indice, portée, nettoyage du vol : chacun retiré → FAIL).

## Mise en ligne

`python3 ../jeux-thea/tools/build.py` (numéro de build ; `deploy.py` refuse s'il n'est pas à jour), commit, `git push` (sauvegarde), puis `python3 deploy.py` (app Coolify `cherche`) (local, gitignoré) : empaquette les fichiers de sa liste `FILES` (un nouveau fichier servi doit y entrer) et les versionne (`?v=<empreinte>`). Le Dockerfile embarqué doit rester sous ≈ 92 Ko : Coolify le ré-encode en base64 dans un seul argument shell (128 Ko), contrôlé par le script. Les bibliothèques de `vendor/` n'y voyagent pas : `ADD` les télécharge au build, version figée et somme sha256 du fichier local (un octet différent = build en échec) ; elles restent servies par le site. Un `git push` ne met pas en ligne. Numéro de build : dans l'en-tête du menu (`TheaKit.buildIn($('#mhead'))`), en bas à droite dans la barre pendant une partie.

<!-- COMMUN:DEBUT (bloc synchronisé depuis jeux-thea/docs/CLAUDE-commun.md, ne pas éditer ici) -->
## Consignes communes aux jeux de Théa

> Bloc synchronisé : source `jeux-thea/docs/CLAUDE-commun.md`. **Ne pas le modifier dans un jeu** : modifier la source, puis `python3 ../jeux-thea/tools/sync.py` (depuis un jeu) ou `python3 tools/sync.py` (depuis `jeux-thea`).
> Référence complète : `docs/FRAMEWORK.md` (copie synchronisée dans chaque dépôt). **La lire par section** (sommaire en tête), jamais en entière sans raison.

### Pour qui
Théa, **3 ans**, sur tablette. Elle ne lit pas.

### Règles de conception (Alban, non négociables) → FRAMEWORK § 3
- **Aucun texte à lire**, tout passe par l'image, l'animation et le geste.
- **Pas de voix de synthèse** (ni `speechSynthesis`, ni voix générée). Bruitages permis, mais le jeu reste compréhensible son coupé.
- **Jamais un bouton posé sur un élément de jeu**, ni un élément sur un autre (contrôlé par test).
- **Pas d'échec** : une erreur fait gigoter l'objet ou dire « non » au guide, rien de plus.
- **Gestes réalistes** : en versant, le récipient d'arrivée est en dessous ; le four s'allume avant d'enfourner ; etc.
- **Chaque geste a un résultat visible.** Déplacer un objet = le **glisser** à sa place ; une tape seule ne le déplace pas (pas de mode facile : retiré de tous les jeux le 13/12/2026). Les gestes qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes (Alban, 29/11/2026).
- Grandes cibles (≈ 12 vmin min.), retour immédiat à chaque tape.
- **Toute page respecte les zones sûres via le kit** (14/12/2026 : en appli installée sur Android, la barre d'état et la barre de navigation recouvraient les écrans) : meta viewport avec `viewport-fit=cover` ; le conteneur racine et tout élément fixé au bord s'écartent de `var(--sat)` / `--sar` / `--sab` / `--sal` (définies par le kit = `env(safe-area-inset-*)`) ; hauteurs en `100dvh`, jamais `100vh` seul ; seul le décor (sans tapes) passe sous les barres. Test : `node ../jeux-thea/tools/safe-area-check.js --only <jeu>` (FRAMEWORK § 9).
- **La mise en page se recalcule via le relayout du kit, jamais figée à l'init** (14/12/2026 : en appli installée, Chrome démarre avec taille et zones sûres provisoires puis les corrige sans `resize`). Le kit surveille la géométrie (sonde `env(safe-area-inset-*)` + ResizeObserver, visualViewport, rotation, retour d'onglet…) et émet un `resize` (+ `TheaKit.onLayout(fn)`) quand elle change vraiment : tout calcul de taille en JS (colonnes, `vmin()` mis en cache, canvas, positions) se refait dans cet écouteur, **sans toucher à l'état de la partie**. Test : `node ../jeux-thea/tools/relayout-check.js --only <jeu>` (FRAMEWORK § 9).
- **Objets posés sur un tableau peint (cherche-et-trouve, trouve le chat…) : ils appartiennent à la peinture** (Alban, 06/12/2026). Taille selon la profondeur (petit au fond, à une fenêtre, sur un toit ; plus grand devant, à l'échelle des gens et objets voisins), pas de grossissement global ni de gros plancher ; teinte du tableau (filtre CSS déclaratif par tableau : soleil, crépuscule, neige, nuit…) et ombre douce au sol, jamais de halo ni de couleurs plus vives que le décor. Seule l'image rapetisse : la zone de tape reste ≥ 12 vmin. L'objet trouvé reprend ses vraies couleurs. Vérifier chaque tableau sur captures.
- **Images peintes → `tools/gpt-img.py`** (gpt-image-2, abonnement ChatGPT d'Alban, 19/12/2026 ; même interface que l'ancien outil, 3 formats natifs recadrés au ratio demandé, pas de fond transparent → détourage `cutout.py` ; FRAMEWORK § 18). **`gemini-img.py` = secours, seulement si Alban le décide** (payé à l'usage). Puis `cutout.py`, `peint.py` comme avant (15/12/2026, refonte d'habille) : un personnage ou un objet peint garde des **proportions vraies** (les bottes couvrent le bas des jambes, aucun trou ; des doigts de gant ronds d'enfant, jamais des griffes ; à défaut, des moufles). Une fenêtre qui sert à lire la météo est **grande et va jusqu'au sol** ; aucun élément peint du fond ne coupe un autre (contrôle dans `overlap-check`). **Discipline** : 3 générations au plus par image, un détourage propre *à la taille d'affichage* (pas au pixel ; s'il résiste après 2 essais → repeindre sur fond uni, recouvrir ou couper plus large), une passe bornée (~40 min) puis on livre et on liste ce qui reste. Un agent a été arrêté le 15/12 après 1 h passée à tourner en rond sur des masques. **Photo réelle d'un enfant** (modèle pour Théa, envoyée au générateur d'images avec l'accord d'Alban) : on la lit à son emplacement, elle ne va **jamais** dans le dépôt, `art-src`, un commit ou une capture publiée ; le résultat reste un dessin animé, pas un portrait.
- **L'aide ne vient jamais seule** : elle s'affiche seulement quand on tape le bouton d'aide 👆 ; si rien ne se passe (≈ 10 s), seul le bouton d'aide bouge (Alban, 06/12/2026). Bouton commun : `TheaKit.help` ; l'aide elle-même = `TheaKit.show` (voile troué + main qui rejoue le geste, 07/12/2026), jamais une simple lueur (FRAMEWORK § 9). **Pas de plein écran automatique** (07/12/2026) : seul le bouton ⛶. Manifeste PWA en `"display": "standalone"`, jamais `fullscreen` ni `display_override` (sinon l'appli installée démarre en plein écran, 13/12/2026).

### Pile technique → FRAMEWORK § 2, 5, 6
- **HTML + CSS + SVG + JS pur**, `<script>` classiques, pas de modules, pas d'outil de construction, pas de React/Vue.
- **GSAP 3.15.1** (cœur + Draggable + InertiaPlugin + MotionPathPlugin + Flip) pour toute animation qui réagit à l'enfant, tout enchaînement et tout glisser-déposer. Optionnels : Physics2DPlugin, MorphSVGPlugin.
- **Howler.js 2.2.4** pour les bruitages, **canvas-confetti 1.9.4** pour la fête de fin.
- Bibliothèques **copiées dans `vendor/`**, jamais chargées depuis un CDN (hors ligne + Cloudflare Access). Ajouter les nouveaux fichiers à `sw.js`.
- Phaser / KAPLAY / PixiJS : non (KAPLAY seulement pour un futur jeu d'action). Rive / Lottie : non.
- Kit commun `thea-kit.js` : **source dans `jeux-thea`**, copie dans chaque jeu, **jamais modifiée dans un jeu** (FRAMEWORK § 9).

### Économie de tokens (obligatoire) → FRAMEWORK § 12
1. Lire ce fichier, puis seulement la section utile de `docs/FRAMEWORK.md`.
2. **Ne jamais lire en entier** un fichier de contenu (dessins, recettes, tableaux) : `grep -n` puis lire autour.
3. **Ne jamais ouvrir `vendor/`, `node_modules/`.**
4. **Ne jamais réécrire ce que la pile fait** : glisser → Draggable ; enchaînement → `gsap.timeline()` ; attente → `gsap.delayedCall()` ; déplacement dans le DOM → Flip ; son → Howler. Un `pointermove` fait main ou des `setTimeout` en cascade = signal d'alerte.
5. Éditions ciblées, jamais réécrire un fichier entier. Un sujet par modification.
6. **Tests ciblés, pas de bout en bout par réflexe** (règle d'or d'Alban, 28/11/2026) : une fonction ajoutée ou corrigée se teste *spécifiquement* (`--only <id>`, l'écran ou le geste touché). La suite complète (`play-check.js` sans filtre, `overlap-check.js` toutes tailles) **seulement pour un gros changement** (moteur, kit commun, mise en page, migration). Toujours ne lire que la fin (`… 2>&1 | tail -20`).
   - **Pas d'emballement dans les tests** (Alban, 13/12/2026 : des correctifs qui passaient 20 à 40 min dans des suites de tests) : budget indicatif **~5 min de tests par correctif**. On lance le test qui couvre ce qui a changé, **une fois** ; on ne relance pas plusieurs suites « pour être sûr », ni en double en arrière-plan.
   - **Pas de doublon entre Hermes et Clawd** (Alban, 25/12/2026, tous les jeux) : on teste la modification et ses effets directs ; ce que l'un a testé sur un commit, l'autre ne le refait pas, et on ne relance rien systématiquement.
   - **Un nouveau test de régression reste petit** : le cas qui reproduit le bug (le format et le scénario signalés par Alban) + 1 format opposé (paysage/portrait). Pas de matrice « 10 formats × 3 parties × toutes les étapes » ; si un balayage large a un intérêt, il va derrière une option (`--full`) et le mode par défaut reste rapide (< 1 min).
   - **Captures** : 3 à 4 suffisent (tablette paysage, tablette portrait, téléphone portrait, + le cas signalé) ; pas de série par légume × étape × format.
   - **Perf-check** seulement si on touche aux animations, aux images ou à la mise en page, et en mode court.
7. Le contenu est déclaratif : ajouter une recette ou un tableau ne touche pas au moteur.
8. Mettre à jour README + partie spécifique de ce `CLAUDE.md` quand la structure change.

### Tests et mise en ligne → FRAMEWORK § 10, 11
- **Aucune mise en ligne sans tests verts** (dernière ligne `VERDICT: OK`) : les tests *ciblés* sur ce qui a changé suffisent pour une petite modif (règle 6). `playwright-core` est installé dans `~/thea-jeux/node_modules` (Chrome : `/Applications/Google Chrome.app`).
- Les nouveaux dessins restent à valider par Alban sur la tablette.
- **Fluide sur la tablette** (Redmi Pad 2, GPU Mali faible) : seuls `transform`/`opacity` s'animent en continu, décoration sans fin = animation du navigateur (pas une boucle GSAP), jamais de `filter`/`box-shadow` flou animé ; on enlève le coût, pas la beauté. Mesure : `node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30` (scénario `tools/perf-scenario.js`, captures avant/après `--shots`/`--diff`) → FRAMEWORK § 17.
- **Numéro de build** : après toute modification, avant le commit, `python3 ../jeux-thea/tools/build.py` (jamais de numéro ni de `VERSION` à la main) → FRAMEWORK § 11.
- Commits en français, messages courts et parlants. Dépôts publics : jamais de secret, jamais `deploy.py` (local, gitignoré).

### Mise en ligne sur Coolify → FRAMEWORK § 11
**Une seule appli installable** (14/12/2026) : l'accueil https://thea.montaigu.org et chaque jeu en sous-chemin **https://thea.montaigu.org/<jeu>/** (plus de sous-domaine par jeu). Seul l'accueil a un manifeste ; un jeu n'en a pas, son `sw.js` ne touche qu'à ses caches (`<jeu>-<build>`), ses chemins sont relatifs. Tous les sites tournent sur **Coolify (Dedibox), projet `thea`**, derrière Cloudflare Access `*.montaigu.org`. **Un `git push` ne met jamais en ligne** (pas de webhook). Se lance **depuis le Mac mini** (les scripts passent par l'accès SSH root à la Dedibox ; l'API HTTP de Coolify répond 403, ne pas l'essayer).

Deux modes, selon le site (la commande exacte est dans la partie propre au jeu, plus haut) :
- **Coolify construit depuis GitHub** (cuisine, habille, veto, dessine, potager, chat, bulles) : tests verts → `python3 ../jeux-thea/tools/build.py .` → commit → `git push` → `python3 ~/.openclaw/scripts/coolify-deploy.py <app>`. Le script attend la fin et affiche `✅ Déploiement terminé` ; il déploie **le dernier commit poussé**, donc un oubli de push = ancienne version en ligne.
- **Script local `deploy.py`** (accueil `jeux-thea`, `cherche`) : tests verts → `build.py` → commit → `git push` (sauvegarde) → `python3 deploy.py`. Il empaquette les fichiers de sa liste `FILES` (un nouveau fichier servi doit y entrer) et refuse si le numéro de build n'est pas à jour.

Vérifier (un `curl` public tombe sur la page Access, 302, ça ne prouve rien) :
- `node ../jeux-thea/tools/live-check.js --only <jeu>` : le jeu en ligne sous `/<jeu>/` (sans erreur console ni 404, SW de portée `/<jeu>/`, pas de manifeste propre) ; sans `--only` : l'accueil (manifeste, icônes, liens) + tous les jeux.
- `python3 ~/.openclaw/scripts/coolify-deploy.py --list` : nom, uuid et statut de chaque app.
- `python3 ~/.openclaw/scripts/dedibox.py exec "docker ps --format '{{.Image}} {{.Status}}' | grep <uuid>"` : en mode GitHub, l'image porte le **SHA du commit** déployé (`<uuid>:<sha>`), à comparer à `git rev-parse HEAD`. En mode `deploy.py` (tag `latest`), regarder un fichier dans le conteneur (`docker exec <conteneur> grep … /usr/share/nginx/html/index.html`).
- Côté tablette, le kit affiche 🔄 si le numéro de build du serveur a changé. La date du build est **tout en haut à droite** dans tous les jeux (Alban, 13/12/2026) : un jeu laisse ce coin libre (test `node ../jeux-thea/tools/kit-build-corner-check.js --only <jeu>`).

Hors de portée d'une session de jeu (c'est le travail de Clawd) : créer l'app Coolify d'un nouveau jeu (domaine `https://thea.montaigu.org/<jeu>`, routage par chemin ; plus d'ingress cloudflared ni de CNAME par jeu). Un nouveau jeu sans app Coolify → le demander, ne pas improviser.
<!-- COMMUN:FIN -->
