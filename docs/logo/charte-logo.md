# Charte du logo Molecule+

Résumé de la charte fournie par l'utilisateur (`Molecule+ — Charte du logo.docx`), implémentée dans
`src/shared/logo/logo.component.*`. Référence pour ne pas retoucher les couleurs/coordonnées sans
revenir à la source — en cas de doute, le document original fait foi.

## Le symbole

Une croix dont chaque bras est une liaison et chaque extrémité un atome. Grille de 64 × 64 unités :

| Élément | Position | Taille | Couleur (version principale) |
|---|---|---|---|
| Atome central | 32, 32 | rayon 9 | Vert accent |
| Atome droit | 53, 32 | rayon 6,5 | Vert accent |
| Atomes haut, bas, gauche | 32,11 · 32,53 · 11,32 | rayon 6,5 | Bleu nuit |
| Liaisons (verticale et horizontale) | de 12 à 52 sur chaque axe | trait de 5, bouts arrondis | Bleu nuit |

L'atome central, plus gros, ancre le symbole. L'atome droit en vert donne une asymétrie qui évite
l'effet de croix médicale générique.

## Le logotype

Le nom s'écrit « molecule+ », tout en minuscules, sans accent et sans espace avant le « + ».

- **Police** : Space Grotesk (Google Fonts), graisse Semi-Bold (600)
- **Le « + »** : graisse Bold (700), en vert accent sur les versions en couleur
- **Approche** : −0,04 em
- **Interligne** : 1
- **Espace symbole–nom** : environ un quart de la hauteur du symbole (32 px pour un symbole de 132 px)

## Couleurs

| Couleur | Hex | Rôle |
|---|---|---|
| Vert accent | `#0B7A5E` | Couleur de marque : atomes accent, « + », fond de l'icône et de la version monochrome |
| Vert clair | `#34D399` | Remplace le vert accent sur fond sombre |
| Bleu nuit | `#0F172A` | Texte et symbole sur fond clair, fond de la version sombre |
| Blanc | `#FFFFFF` | Fond du logo principal, symbole et texte sur fonds foncés |
| Gris vert | `#F3F6F5` | Fond neutre de présentation |

Alternatives prévues pour le vert accent (non utilisées actuellement) : bleu pétrole `#0E7490`,
indigo `#4338CA`, orange `#C2410C`.

**Volontairement indépendant de la palette de l'app** (`_theme-vars.scss`, vert apothicaire
`#1F6F54`) — décision actée avec l'utilisateur : le logo garde ses propres couleurs partout où il
apparaît, le reste de l'UI (boutons, badges, sidebar) garde sa palette existante.

## Déclinaisons

| Version | Fond | Symbole | Nom |
|---|---|---|---|
| Logo principal | Blanc | Bleu nuit, 2 atomes en vert accent | Bleu nuit, « + » en vert accent |
| Fond sombre | Bleu nuit | Blanc, 2 atomes en vert clair | Blanc, « + » en vert clair |
| Icône d'application | Carré vert accent, coins arrondis (~24 % du côté) | Blanc, atome central en bleu nuit | Sans le nom |
| Monochrome | Vert accent | Tout en blanc | Tout en blanc, « + » compris |

## Règles d'usage

- **Fond blanc ou clair** → logo principal
- **Fond sombre** → version fond sombre (vert clair à la place du vert accent)
- **Écran d'accueil, favicon, magasin d'applications** → icône d'application, sans le nom
- **Fond vert de la marque, impression une couleur** → version monochrome

**Restent à définir** (pas dans la charte reçue) : la taille minimale d'affichage et la zone de
protection autour du logo.

## Où il est utilisé dans l'app

- `login.component.html` (`.login-card__brand`) — fond blanc → `variant="principal"`.
- `sidebar.component.html` (`.sidebar__logo`) — posé sur `$gradient-sidebar` (vert de la marque, pas
  le bleu nuit de la charte) → `variant="monochrome"`, remplace l'ancien mark ad hoc « M+ ».
- `public/favicon.svg` (+ `favicon.ico` en repli) — `variant="icone"`, dupliqué en SVG statique
  (le composant Angular ne peut pas servir un favicon).
