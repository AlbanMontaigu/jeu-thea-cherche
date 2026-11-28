# Cherche et trouve — jeu de Théa

https://cherche.montaigu.org (derrière Cloudflare Access, comme les autres hôtes montaigu.org)

Idée de Cécile (28/11/2026) : un cherche-et-trouve à la portée de Théa (3 ans), inspiré de son « Search it ».
Aucun texte, aucune voix : tout passe par l'image, l'animation et de petits sons synthétisés.

- 8 scènes en emoji (ferme, jardin, mer, verger « trouve toutes les pommes », goûter, forêt, chambre avec Nala 🐈, espace), du plus facile au plus dur
- positions et objets tirés au hasard à chaque partie
- indice : halo large après 10 s, resserré après 20 s ; mauvaise touche = l'objet gigote, jamais d'échec
- étoiles par scène dans `localStorage`

## Modifier / redéployer

- `scenes.js` : les 24 tableaux (zones, objets, cachettes) et la difficulté par niveau (`LEVELS`)
- `decor.js` : les décors SVG (`DECOR`) et le premier plan des cachettes (`FRONT`)
- `index.html` : le moteur du jeu (placement, indices, envol vers la liste, sons)
- Tester localement : ouvrir `index.html#s=N` (N = numéro du tableau, 0 à 23)
- Publier : `python3 deploy.py` — les fichiers partent en tar.gz dans le Dockerfile, car Coolify passe le Dockerfile dans un seul argument shell (limite 128 Ko)

## Infra (posée une fois le 28/11/2026)

- App Coolify `cherche` (uuid `s6p8vlbmhtbjyepskqzpghlq`, projet `thea`), Dockerfile embarqué, même mécanique que `projects/portal`
- Ingress `cherche.montaigu.org` dans `/etc/cloudflared/config.yml` (sauvegarde `config.yml.bak-20261128-cherche`) + CNAME via `cloudflared tunnel route dns`
