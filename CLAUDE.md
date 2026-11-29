# Cherche et trouve — jeu de Théa

https://cherche.montaigu.org — retrouver des objets cachés dans un tableau. 36 tableaux, 3 niveaux, variantes à chaque partie. Détail du jeu : `README.md`.

Migré sur le framework le 29/11/2026 (GSAP 3.15.1 + MotionPathPlugin + canvas-confetti, plus aucun moteur fait main).

## Fichiers (où chercher)

- `game.js` : **le moteur** — variantes (`variant`, `setup`), placement (`place`, `touchable`), partie (`play`), gigotement (`wiggle`), envol vers la case (`flyTo`, MotionPath), indices (`armHints`, `hint`), fête (`win`, `dance`, `party`), sons synthétisés `AudioContext` (gardés, FRAMEWORK § 7).
- `scenes.js` : **contenu** — les tableaux (zones, objets, cachettes), `LEVELS` et `DETAILS` (fouillis du décor par tableau). Données seulement.
- `decor.js`, `decor2.js` : **dessins** SVG des décors (`DECOR`) et premiers plans (`FRONT`). Gros fichiers : `grep -n`, jamais lus en entier.
- `style.css` : mise en page et décor (CSS = décor seulement).
- `index.html` : la page, charge les scripts dans l'ordre (FRAMEWORK § 5).
- `vendor/` : gsap, MotionPathPlugin (3.15.1), confetti (1.9.4). Jamais ouvert.
- `thea-kit.js` : copie du kit commun, ne pas modifier ici. Les boutons sont rangés dans la barre du jeu via `TheaKit.dock()`.
- `art/<tableau>/` : **tableaux peints** (Gemini) — `bg-l.webp` / `bg-p.webp` (fond paysage 21:9 / portrait 2:3) + un autocollant `.webp` détouré par objet, détail et cachette. Description dans `scenes.js` (`PAINT_FERME` : zones et cachettes en % de l'image, emoji → fichier). Seul `ferme` (n° 0) est peint au 29/11/2026, à valider par Alban avant les autres.
- `art-src/` (gitignoré) : planches et consignes Gemini d'origine. `tools/gemini-img.py` (génération, clé dans `~/.openclaw/secrets/`, réponse coupée par le proxy du sandbox → hors sandbox), `tools/cutout.py` (détourage d'une planche en autocollants).
- `tools/` : les tests. `docs/FRAMEWORK.md` : copie synchronisée du framework.

## Règles du moteur

- **Tableau peint** (`paint` dans la scène) : fond recadré `object-fit: cover`, jamais étiré ; `paintMap` ramène les zones de l'image à l'écran (rognées à la partie visible, marge d'un demi-objet). Rien de ce qu'on cherche n'est peint dans le fond (Théa taperait un dessin qui ne réagit pas). Tourner l'écran en pleine partie → `resize` → `geom` + `arrange` replacent ce qui reste à trouver avec la bonne image. Pas d'ambiances (`pals`) : c'est une image. Nouveau tableau peint : planches 4×3 sur fond blanc, sans liseré d'autocollant, puis `tools/cutout.py`.
- Un écran = une portée GSAP : `enter()` (appelé par `menu()` et `play()`) annule tout ce que l'écran précédent avait lancé (envol, indice, danse, attentes). Ce qui naît d'une tape passe par `within(fn)`. Attente : `gsap.delayedCall`, jamais `setTimeout`.
- La pose de repos d'un objet (centrage, penché, miroir) est posée par `gsap.set` et retenue dans `it.rot` / `it.mir` : toute animation d'un objet y revient. Pas de `translate`/`rotate`/`scale` CSS sur `.item`, pas d'animation CSS sur un élément animé par GSAP (FRAMEWORK § 6.9).
- Un objet à trouver n'est jamais entièrement recouvert : après placement, `touchable()` le fait passer devant si aucun doigt ne l'atteint (arrivait 7 fois sur 320 en portrait téléphone, palier max).
- Fouillis (`decorate`) : placement vraisemblable (droits sauf `LOOSE`, perspective dans les zones hautes, agglutinés au pied des voisins, `DZONES` pour les zones propres aux détails, en miroir via `setup`). Puis : éléments `.deco` non comptés comme objets, derrière les `.item` ; les `.deco.front` (part `detFront`) sont petits, à distance du centre de chaque objet, et `pointer-events: none` (n'empêchent ni les tapes ni `touchable()`). Chaque zone est plafonnée à sa place réelle en pixels (`room`), pour que les zones fines restent lisibles en portrait. Un emoji de `DETAILS` ne doit jamais être dans le `pool` du tableau.
- Indice : voile large après 18 s sans trouver, resserré après 32 s. Mauvaise touche = l'objet gigote, jamais d'échec.

## Tester (obligatoire avant mise en ligne)

- Ouvrir un tableau précis : `index.html#s=N` (0 à 35) ; forcer une variante : `#s=N&f=1&p=snow&t=2&r=5&a=1` (miroir, ambiance, palier, tirage, mode série).
- `node tools/check.js 2>&1 | tail -3` : cohérence du contenu (sans navigateur).
- `node tools/play-check.js [--only 0,5] 2>&1 | tail -20` : partie complète au doigt, 36 tableaux × 3 réglages × 2 écrans (mauvaise tape, bonnes tapes, ▶️, étoile, indice, changement d'écran en plein vol). ~4 min.
- `node tools/layout-check.js 2>&1 | tail -20` : 7 tailles d'écran, 36 tableaux, aucun bouton du kit hors de la barre, rien ne se chevauche.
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
- **Chaque geste a un résultat visible.** Déplacer un objet = le **glisser** à sa place ; une tape seule ne déplace qu'en **mode facile** (bouton pour les parents). Les gestes qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes (Alban, 29/11/2026).
- Grandes cibles (≈ 12 vmin min.), retour immédiat à chaque tape, aide visuelle si rien ne se passe (≈ 10 s).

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
7. Le contenu est déclaratif : ajouter une recette ou un tableau ne touche pas au moteur.
8. Mettre à jour README + partie spécifique de ce `CLAUDE.md` quand la structure change.

### Tests et mise en ligne → FRAMEWORK § 10, 11
- **Aucune mise en ligne sans tests verts** (dernière ligne `VERDICT: OK`) : les tests *ciblés* sur ce qui a changé suffisent pour une petite modif (règle 6). `playwright-core` est installé dans `~/thea-jeux/node_modules` (Chrome : `/Applications/Google Chrome.app`).
- Les nouveaux dessins restent à valider par Alban sur la tablette.
- **Numéro de build** : après toute modification, avant le commit, `python3 ../jeux-thea/tools/build.py` (jamais de numéro ni de `VERSION` à la main) → FRAMEWORK § 11.
- Commits en français, messages courts et parlants. Dépôts publics : jamais de secret, jamais `deploy.py` (local, gitignoré).

### Mise en ligne sur Coolify → FRAMEWORK § 11
Tous les sites tournent sur **Coolify (Dedibox), projet `thea`**, derrière Cloudflare Access `*.montaigu.org`. **Un `git push` ne met jamais en ligne** (pas de webhook). Se lance **depuis le Mac mini** (les scripts passent par l'accès SSH root à la Dedibox ; l'API HTTP de Coolify répond 403, ne pas l'essayer).

Deux modes, selon le site (la commande exacte est dans la partie propre au jeu, plus haut) :
- **Coolify construit depuis GitHub** (cuisine, habille, veto, dessine) : tests verts → `python3 ../jeux-thea/tools/build.py .` → commit → `git push` → `python3 ~/.openclaw/scripts/coolify-deploy.py <app>`. Le script attend la fin et affiche `✅ Déploiement terminé` ; il déploie **le dernier commit poussé**, donc un oubli de push = ancienne version en ligne.
- **Script local `deploy.py`** (accueil `jeux-thea`, `cherche`) : tests verts → `build.py` → commit → `git push` (sauvegarde) → `python3 deploy.py`. Il empaquette les fichiers de sa liste `FILES` (un nouveau fichier servi doit y entrer) et refuse si le numéro de build n'est pas à jour.

Vérifier (un `curl` public tombe sur la page Access, 302, ça ne prouve rien) :
- `python3 ~/.openclaw/scripts/coolify-deploy.py --list` : nom, uuid et statut de chaque app.
- `python3 ~/.openclaw/scripts/dedibox.py exec "docker ps --format '{{.Image}} {{.Status}}' | grep <uuid>"` : en mode GitHub, l'image porte le **SHA du commit** déployé (`<uuid>:<sha>`), à comparer à `git rev-parse HEAD`. En mode `deploy.py` (tag `latest`), regarder un fichier dans le conteneur (`docker exec <conteneur> grep … /usr/share/nginx/html/index.html`).
- Côté tablette, le kit affiche 🔄 si le numéro de build du serveur a changé.

Hors de portée d'une session de jeu (c'est le travail de Clawd) : créer l'app Coolify d'un nouveau jeu, l'ingress cloudflared, le CNAME, l'accès Cloudflare. Un nouveau jeu sans app Coolify → le demander, ne pas improviser.
<!-- COMMUN:FIN -->
