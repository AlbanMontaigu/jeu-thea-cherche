# Cherche et trouve — jeu de Théa

https://thea.montaigu.org/cherche/ (derrière Cloudflare Access, comme les autres hôtes montaigu.org)

Idée de Cécile (28/11/2026) : un cherche-et-trouve à la portée de Théa (3 ans), inspiré de son « Search it ».
Aucun texte, aucune voix : tout passe par l'image, l'animation et de petits sons synthétisés.

- 36 tableaux (3 niveaux) en décors SVG + emoji ; 12 ajoutés le 28/11 au soir : potager, mare, pique-nique, Noël, ferme sous la neige, forêt d'automne, désert, anniversaire, gare, dinosaures, cirque, boulangerie (`decor2.js`)
- positions et objets tirés au hasard à chaque partie
- **détails du décor** (29/11/2026, demande d'Alban : « plein de détails pour mieux cacher les objets ») : chaque tableau a son fouillis (`DETAILS` dans `scenes.js` : feuilles, cailloux, fleurs, fruits ressemblants…), semé à chaque partie — 28 / 40 / 52 éléments selon le niveau, +6 par palier. Placement vraisemblable : posés droits (seuls feuilles, plumes, bulles… tournent), plus petits au fond d'une zone haute (perspective), une moitié au pied d'un objet ou d'un autre détail (touffe au pied du lapin), rien de lourd dans le ciel ni en pleine eau, zones propres aux détails (`DZONES` : nids sur les branches de la forêt). Derrière les objets (une tape les fait gigoter) ; dès le niveau 2, une partie passe devant, petits et jamais sur le centre d'un objet (les tapes les traversent). Chaque zone ne reçoit que ce qu'elle tient vraiment à l'écran : en portrait téléphone, une étagère ou une tête de lit reste lisible et le surplus va dans les grandes zones. Jamais un objet du tableau ni un emoji Unicode 15+ (`node tools/check.js` le contrôle)
- **tableaux peints** (29/11/2026, demande d'Alban : « très détaillé comme un vrai cherche et trouve ») : les 36 tableaux (la ferme le 29/11, les 35 autres le 30/11) ont un fond peint par Gemini, une image par orientation (paysage / portrait), recadrée sans déformation, et des animaux et objets en autocollants peints dans le même style, détourés (fonds dans `art/<tableau>/`, autocollants communs dans `art/spr/`), à l'échelle naturelle du tableau. Même jeu qu'avant : tirage, tailles, penché, miroir, cachettes (buisson, botte de foin), fouillis, gigotement, envol, indices. Tourner la tablette en pleine partie change d'image et replace les objets restants. Le décor SVG reste en repli
- **objets fondus dans le tableau** (06/12/2026, retour d'Alban : « trop de contraste, et quand ils sont loin ils doivent être plus petits ») : perspective plus forte (0,4 au fond d'une zone de sol → 1,2 devant, `PAINT_DEPTH`), image jamais sous 0,3 × la taille du niveau, zone de tape inchangée (`minTap`) ; teinte du tableau sur les autocollants (`TEINTE`/`TEINTES` dans `scenes.js` : jour, doré, froid, nuit, eau, intérieur) et ombre douce vers le sol au lieu du halo sombre. L'objet trouvé reprend ses vraies couleurs dans l'envol et dans sa case. Captures : `node tools/shot.js [DOSSIER] [1280x800:ferme …]` (hasard figé, pour comparer avant / après)
- **variantes** (`variant()`/`setup()` dans `index.html`) : à partir de la 2e partie d'un tableau, décor en miroir (1 fois sur 2), ambiance tirée dans `pals` (jour, coucher de soleil, automne, neige, nuit), herbes/fleurs/nuages redistribués (`SEED_OFS`), cachettes décalées
- **paliers** : toutes les 2 étoiles d'un tableau, +3 objets, un peu plus petits, plus souvent cachés ; +1 objet à trouver au palier 2 ; mode surprise « trouve tous les … » (1 fois sur 5 dès le palier 1) ; 👑 sur la carte à 6 étoiles
- carte 🎲 en tête du menu : tableau au hasard
- tests forcés : `index.html#s=N&f=1&p=snow&t=2&r=5&a=1` (miroir, ambiance, palier, tirage, mode série) ; contrôle hors navigateur : `node tools/check.js` ; partie complète : `node tools/play-check.js`
- **aucun bouton sur le tableau** (29/11/2026) : 🌈, plein écran et 🔄 du kit sont rangés (`TheaKit.dock`) dans la boîte à outils 2×2 à gauche de la barre (🏠 ⛶ / 🌈 🔄) pendant la partie, et dans l'en-tête du menu à côté de 🔎 — avant, ils flottaient en haut du tableau et pouvaient cacher un objet
- contrôle de mise en page : `node tools/layout-check.js [--shots DIR]` (playwright-core de `~/thea-jeux/node_modules` + Chrome) — 7 tailles d'écran × 36 tableaux × (palier max, mode série) + menu + 🔄 forcé : aucun bouton du kit flottant ni sur le tableau, barre sans chevauchement ni débordement, cases rondes, rien d'écrasé (518 écrans, 0 défaut au 29/11). Vérifié par mutation : sans le rangement, ou avec des cases trop larges en portrait, il passe au rouge
- aide : seulement sur demande, bouton main 👆 dans la barre du bas (à la place de ▶️ pendant la partie). Après 10 s sans rien trouver, seul ce bouton bouge ; une tape dessus allume un halo près de l'objet à chercher. Mauvaise touche = l'objet gigote, jamais d'échec
- étoiles par scène dans `localStorage`

## Modifier / redéployer

- `scenes.js` : les 36 tableaux (zones, objets, cachettes) et la difficulté par niveau (`LEVELS`)
- `decor.js` : les décors SVG (`DECOR`) et le premier plan des cachettes (`FRONT`)
- `game.js` : le moteur du jeu (placement, indices, envol vers la liste, sons), sur GSAP + canvas-confetti (`vendor/`) depuis le 29/11/2026 ; `style.css` : mise en page ; `index.html` : la page
- Tester localement : ouvrir `index.html#s=N` (N = numéro du tableau, 0 à 35)
- Publier : `python3 deploy.py` — les fichiers partent en tar.gz dans le Dockerfile, car Coolify passe le Dockerfile dans un seul argument shell (limite 128 Ko)

## Infra (posée une fois le 28/11/2026)

- App Coolify `cherche` (uuid `s6p8vlbmhtbjyepskqzpghlq`, projet `thea`), Dockerfile embarqué, même mécanique que `projects/portal`
- Depuis le 14/12/2026 : servi sous https://thea.montaigu.org/cherche/ (domaine Coolify `https://thea.montaigu.org/cherche`, routage par chemin) ; ancien ingress `cherche.montaigu.org` et CNAME supprimés. Historique : ingress posé le 28/11/2026 (sauvegarde `config.yml.bak-20261128-cherche`) + CNAME via `cloudflared tunnel route dns`
