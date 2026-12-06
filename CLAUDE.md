# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Document vivant.** Ce repo est au tout début de son existence (authentification, `referentiel`,
> `admin`). Mets ce fichier à jour à chaque fois qu'une décision d'architecture ou un module
> significatif est ajouté — ne laisse pas la doc dériver du code comme point de départ,
> construis-la en même temps.

## What this is

Molecule+ est un logiciel de gestion pour **pharmacies d'officine** (pharmacies de ville indépendantes,
par opposition aux pharmacies internes d'hôpital). Marché de lancement : Djibouti et la zone
francophone (locale `fr-FR`, devise DJF). C'est le frontend Angular ; l'API vit dans le repo séparé
`molecule-plus-back` (voir plus bas).

**Lien avec Totalis** (`E:\git\totalis\totalis`, repo voisin) : Molecule+ en est un **cousin visuel**
(palette, typographie, composants repris de son design system) mais **pas un module de Totalis** — code,
dépôts, base de données et déploiement totalement séparés. Totalis gère la pharmacie *interne* d'un
hôpital (module `pharmacie_intern`) ; Molecule+ gère une officine indépendante qui vend au public.
Voir `docs/apercu-metier.md` pour la vue d'ensemble et la roadmap, et `docs/metier-officine.md` pour
le fonctionnement métier détaillé (livraison → stock → lots → vente → alertes → rôles).

## Commands

```bash
npm install
npm start           # ng serve --port 4300 (port fixé dans angular.json)
npm run build        # ng build
npm run watch         # ng build --watch --configuration development
npm test              # ng test (Karma/Jasmine)
```

Nécessite l'API `molecule-plus-back` démarrée en parallèle (voir son propre CLAUDE.md) — sans elle,
le login échoue mais l'app compile et se sert normalement.

## Architecture

### État actuel (authentification, `referentiel`, `admin`)

Modules métier posés : `referentiel` (produits + fournisseurs, lot 1) et `admin` (comptes/rôles,
transversal — voir `docs/metier-officine.md` §16 et §4). Pas de NgRx store branché, pas des modules
suivants (stock/ventes/ordonnances) — ces fondations seront posées au fur et à mesure, pas par
anticipation.

**Quand un store devient nécessaire** : reprendre tel quel le découpage de Totalis plutôt que d'en
inventer un autre — un dossier `src/store/<feature>/` à la racine (cohérent avec le `baseUrl` ci-dessous),
un fichier par responsabilité (`.actions.ts`, `.effects.ts`, `.reducer.ts`, `.selectors.ts`),
`createReducer`/`createSelector` modernes, lecture via `store.selectSignal(...)`. Aucune slice NgRx
locale dans un module métier. Détail et sources dans `docs/reuse-totalis.md`.

**Avant de coder un module métier**, vérifier `docs/reuse-totalis.md` : chaque module y a sa section
listant ce qui est récupérable de Totalis (frontend et backend), ce qu'il faut construire de zéro
(ex. session de caisse, stupéfiants, FEFO — rien d'équivalent chez Totalis), et un anti-pattern avéré
à ne pas reproduire (stocker la quantité/le lot sur la fiche produit).

```
src/
├── app/
│   ├── authentication/login/   # page de connexion
│   ├── dashboard/               # tableau de bord réel : grille de modules filtrée par rôle
│   ├── referentiel/              # module produits + fournisseurs (lot 1)
│   │   ├── produits/produit-list, produit-form
│   │   ├── fournisseurs/fournisseur-list, fournisseur-form
│   │   └── referentiel.routes.ts
│   ├── admin/                     # module comptes + rôles (transversal)
│   │   ├── comptes/compte-list, compte-form
│   │   └── admin.routes.ts
│   ├── layout/                     # châssis persistant de l'espace authentifié
│   │   ├── shell/shell.component.ts   # sidebar + <router-outlet>, collapse/mobile
│   │   └── sidebar/sidebar.component.ts # nav par rôle, "bleu de minuit" façon Totalis
│   ├── app.config.ts            # providers (router, http, i18n)
│   └── app.routes.ts            # '/connection' (hors châssis), puis châssis → dashboard/referentiel/admin
├── core/
│   ├── interceptor/auth.interceptor.ts
│   ├── guard/
│   │   ├── authenticated.guard.ts
│   │   └── module-access.guard.ts
│   ├── structure/
│   │   ├── role.ts, module-access.ts        # rôles + matrice de permissions (voir § suivant)
│   │   ├── dashboard-modules.ts               # catalogue des 9 modules — partagé dashboard + sidebar
│   │   └── produit-labels.ts, fournisseur-labels.ts
│   └── types/
│       ├── User.ts                            # UserLoad + UserCreateInput/UserUpdateInput (module admin)
│       ├── Produit.ts, Fournisseur.ts
│       └── Import.ts                          # RapportImport — reflet du rapport POST /<module>/import
├── services/
│   ├── core/auth.service.ts
│   ├── referentiel/produit.service.ts, fournisseur.service.ts  # CRUD + importer(csv)
│   └── admin/compte.service.ts
├── shared/
│   ├── module-icon/module-icon.component.ts  # les 9 icônes de module, un seul endroit (dashboard + sidebar)
│   └── csv-import/csv-import.component.ts     # bouton import + modèle + rapport, générique (voir § referentiel)
├── assets/scss/                 # _tokens.scss + _mixins.scss (Totalis) + _shared-ui.scss (chrome générique)
└── environments/
```

`tsconfig.json` a `baseUrl: "./src/"` — comme Totalis, les imports type `core/...`, `services/...`
se résolvent depuis `src/`, pas depuis `src/app/`. Garde cette convention si tu ajoutes des dossiers au
même niveau (`store/`, `shared/`...).

### Authentification

Même contrat que l'API Totalis existante, posé intentionnellement pour rester familier :

- Cookies **httpOnly** (`accessToken` courte durée, `refreshToken` longue durée) — jamais de JWT en
  clair côté client. `AuthService` ne garde que l'id utilisateur en `localStorage`.
- `core/interceptor/auth.interceptor.ts` ajoute `withCredentials: true` à chaque requête et gère le
  rafraîchissement automatique sur 401 (`TOKEN_EXPIRED`/`NO_TOKEN` → retry après refresh ;
  `REFRESH_TOKEN_EXPIRED`/`INVALID_TOKEN` → déconnexion + redirection vers `/connection`).
- `environment.apiUrl` pointe vers `http://localhost:4301/api` en dev.

**Connexion rapide (hors production uniquement)** : `login.component` affiche sous le formulaire un
bloc « Connexion rapide (développement) » — un bouton par rôle (`ROLE_OPTIONS`, déjà trié par label),
qui renseigne `login`/`password` et soumet directement. Identifiant = rôle en minuscules, mot de passe
`dev1234` pour les huit — convention qui doit correspondre exactement à
`molecule-plus-back/app/scripts/seed-dev-roles.js` (`npm run seed:dev-roles`, à lancer une fois en
local pour que ces comptes existent). Masqué via `@if (!estProduction)` (`environment.production`) —
**mais ce n'est qu'une barrière d'affichage**, pas la vraie barrière de sécurité : celle-ci est que ces
comptes ne doivent jamais exister hors d'une base locale/dev (voir l'avertissement dans
`seed-dev-roles.js` et le CLAUDE.md du backend). Vérifié en conditions réelles : les huit paires
login/`dev1234` s'authentifient (`200`) avec exactement le rôle attendu — un bug trouvé en vérifiant
(3 comptes préexistants avec un autre mot de passe auraient cassé silencieusement 3 boutons sur 8) a
été corrigé côté script avant cette vérification, pas après.

### Rôles et permissions

Scaffold posé (pattern repris de Totalis, adapté sans store NgRx — voir `docs/reuse-totalis.md`) :

- `core/structure/role.ts` — enum `Role` des 8 rôles de `metier-officine.md` §4, + `ROLE_LABELS`
  (`Record` qui force une erreur de compilation si un rôle est ajouté sans son libellé).
- `core/structure/module-access.ts` — `MODULE_ACCESS`, table déclarative unique
  module → rôles autorisés en écriture/lecture/destinataire. Reflet direct de la matrice §4 ;
  si la matrice change, ce fichier change avec elle, jamais l'inverse.
- `core/guard/module-access.guard.ts` — `moduleAccessGuard(module, level?)`, un `CanActivateFn`
  générique à poser sur chaque route de module métier (`canActivate: [authenticatedGuardGuard,
  moduleAccessGuard(ModuleName.ADMIN)]`) une fois qu'un premier module a des routes à protéger.

**Ce guard reste côté client** : de l'UX, pas la seule ligne de défense. Côté serveur,
`molecule-plus-back/app/structure/module-access.js` + `middleware/requireModuleAccess(module, niveau)`
reflètent la même table que `module-access.ts` (plus de rôles recopiés en dur route par route, voir
le CLAUDE.md de ce repo) — mais poser l'appel `requireModuleAccess(...)` sur une route reste manuel :
tant qu'un nouveau module n'a pas posé le sien, un appel HTTP direct le contourne entièrement. Testé :
un rôle `CAISSIER` reçoit `403` sur `POST /api/produits` et sur `GET /api/users`.

### Module `referentiel` (lot 1 — produits & fournisseurs)

Premier module métier du repo, construit à partir de `docs/metier-officine.md` §3/§5.1 et de
`docs/reuse-totalis.md`. Sert de référence de structure pour les modules suivants :

- **Routes** `/referentiel/produits[/nouveau|:id]` et `/referentiel/fournisseurs[/nouveau|:id]`,
  lazy-loadées via `referentiel.routes.ts`, chargées depuis `app.routes.ts` avec
  `canActivate: [authenticatedGuardGuard, moduleAccessGuard(ModuleName.REFERENTIEL)]` sur la route
  parente (niveau `'any'` — lecture ou écriture suffit) et `moduleAccessGuard(ModuleName.REFERENTIEL,
  'ecriture')` explicitement sur les routes de formulaire.
- **Données** : `core/types/Produit.ts`/`Fournisseur.ts` reflètent les schémas Mongo — volontairement
  **aucun champ de stock/lot/péremption** sur le produit (voir l'anti-pattern Totalis documenté dans
  `docs/reuse-totalis.md`).
- **UI** : composants standalone, formulaires `ngModel` (pas de reactive forms, cohérent avec
  `login.component.ts`), chrome générique (page/en-tête/recherche/tableau/badges/formulaire) factorisé
  dans `src/assets/scss/_shared-ui.scss` — classes globales réutilisables par les modules suivants,
  pas de style dupliqué par composant.
- **Bug trouvé et corrigé en l'utilisant** : `hasModuleAccess`/`moduleAccessGuard` défaultaient à
  `'ecriture'`, ce qui aurait bloqué Titulaire/Gestionnaire de la simple lecture (ils ne sont que dans
  `ecriture`, pas `lecture`, dans `MODULE_ACCESS`). Corrigé avec un niveau `'any'` (union des trois
  niveaux) comme défaut — voir le commentaire dans `core/structure/module-access.ts`.
- Testé en conditions réelles (serveurs + MongoDB locaux, navigateur) : création/édition/désactivation
  de produit et de fournisseur, sélection du fournisseur préféré, blocage effectif d'un rôle
  `ADMIN` (aucun accès au module) à la fois sur le lien de navigation et sur l'URL directe.

**Import CSV en masse** : saisir un catalogue de plusieurs centaines de références une par une via le
formulaire n'est pas réaliste pour peupler l'officine au démarrage — voir
`molecule-plus-back/CLAUDE.md` pour le détail du contrat `POST /api/produits/import` et
`/api/fournisseurs/import` (upsert, rapport ligne par ligne, body `{ csv }`).

- `shared/csv-import/csv-import.component.ts` — composant générique (sans règle métier, même logique
  que `module-icon.component.ts`) : un bouton « Importer CSV » (lit le fichier via `FileReader`, émet
  son contenu texte en `(fichierChoisi)`), un bouton « Télécharger le modèle » (construit un CSV
  d'en-têtes à partir de `[colonnesModele]`, aucun appel réseau), et l'affichage du rapport reçu en
  `[rapport]`. Il ne fait jamais lui-même l'appel HTTP — c'est au composant parent d'appeler le
  service et de lui repasser le résultat, pour que ce composant reste réutilisable par n'importe quel
  futur module avec le même besoin.
- `produit-list.component.ts`/`fournisseur-list.component.ts` appellent chacun `produitService.importer(csv)`/
  `fournisseurService.importer(csv)` et rechargent la liste après coup. `COLONNES_MODELE_PRODUITS`/
  `COLONNES_MODELE_FOURNISSEURS` (constantes locales à chaque composant liste) doivent rester
  synchronisées avec les champs acceptés côté backend (`CHAMPS_TEXTE_PRODUIT`/etc. dans
  `molecule-plus-back/app/routes/produit.js` et `fournisseur.js`) — deux repos séparés, synchronisation
  manuelle comme pour `module-access.ts`/`module-access.js`.
- Vérifié en conditions réelles (API directe, comptes `seed:dev-roles`) : import créant 2 produits et
  rejetant 1 ligne sans code interne avec le bon numéro de ligne, réimport du même fichier avec un prix
  modifié compté en `misAJour` plutôt qu'en doublon, valeur de rayon/type hors énum rejetée avec un
  message explicite, `CAISSIER` → `403`, corps sans `csv` → `400`. Rendu visuel du bouton/rapport dans
  le navigateur **non vérifié** — Claude-in-Chrome restait déconnecté au moment de cette implémentation
  (voir la note équivalente plus bas sur le châssis sidebar) ; à confirmer par un test manuel.

### Module `admin` (comptes & rôles — transversal)

Deuxième module métier, construit à partir de `docs/metier-officine.md` §4/§14 et de
`docs/reuse-totalis.md`. Contrairement à `referentiel`, `MODULE_ACCESS.admin` n'a qu'un niveau
`ecriture` — pas de `lecture` séparée : Titulaire/Admin voient le module, personne d'autre, et c'est
vrai à la fois pour la liste et pour le détail (pas de nuance « je peux consulter sans modifier »).

- **Routes** `/admin/comptes[/nouveau|:id]`, mêmes conventions que `referentiel` (`admin.routes.ts`,
  guard `'any'` sur la route parente dans `app.routes.ts`, `'ecriture'` explicite sur les routes de
  formulaire — ici les deux ensembles de rôles sont identiques, mais la cohérence de structure
  compte plus que l'économie d'une ligne).
- **Formulaire** : `login`/mot de passe seulement à la création (`login` devient un champ désactivé
  en édition — changer l'identifiant d'un compte existant n'est pas un cas traité) ; les rôles sont
  une liste de cases à cocher (`roleCoche()`/`basculerRole()`, pas de binding `ngModel` natif sur un
  groupe de checkboxes) construite depuis `ROLE_OPTIONS` ; `enabled` n'apparaît qu'en édition.
- **Journal d'audit** : `molecule-plus-back` écrit une entrée `AuditLog` (`before`/`after`/
  `changedFields`) sur chaque création/modification de compte — reflet du schéma Totalis recommandé
  dans `docs/reuse-totalis.md`. Pas encore d'écran pour le consulter, seulement l'écriture.
- **Pas construit dans cette première tranche** : réinitialisation de mot de passe, garde-fou contre
  l'auto-verrouillage (un Titulaire qui se retire son propre rôle Titulaire/Admin), consultation du
  journal d'audit. À traiter quand le besoin se présente, pas par anticipation.
- Testé en conditions réelles : création d'un compte multi-rôles, modification des rôles, désactivation
  (confirmé : un compte désactivé ne peut plus se connecter, `401`), réactivation, blocage d'un rôle
  `CAISSIER` à la fois sur la route Angular et sur `GET /api/users` (`403` — pas seulement l'écriture),
  et les 4 entrées `AuditLog` correspondantes vérifiées directement en base.
- **Bug trouvé en documentant ce module, corrigé avant de passer au suivant** : désactiver un compte
  ne coupait pas une session déjà active — le token d'accès déjà émis restait valide jusqu'à 15 min.
  Corrigé côté backend (`tokenVersion` incrémenté + `refreshToken` effacé à la désactivation,
  `middleware/auth.js` vérifie `tokenVersion` à chaque requête) et vérifié en conditions réelles :
  session caissier active → désactivation par un autre compte → même requête suivante rejetée en
  `401` immédiatement, sans attendre l'expiration.

### Châssis applicatif : sidebar + shell

L'espace authentifié a maintenant un châssis persistant, directement inspiré de la sidebar réelle de
Totalis (`totalis/src/layout/sidebar/`), pas seulement de ses tokens de couleur :

- **`app.routes.ts`** : `/connection` reste hors châssis (page de connexion plein écran, comme chez
  Totalis). Toutes les routes authentifiées (`dashboard`, `referentiel/**`, `admin/**`) sont des
  **filles** d'une route parente qui charge `ShellComponent` — `authenticatedGuardGuard` ne vit donc
  qu'à cet endroit, plus besoin de le répéter sur chaque route enfant. Les guards de module
  (`moduleAccessGuard(...)`) restent posés individuellement sur chaque enfant.
- **`layout/sidebar/sidebar.component.ts`** — fond "bleu de minuit"
  (`$gradient-sidebar: linear-gradient(165deg, #0c3a66 0%, #082747 55%, #04141f 100%)`, ajouté à
  `_tokens.scss`) repris tel quel de Totalis, pas une teinte approchée. Liste filtrée par
  `accessibleDashboardModules(roles)` (voir plus bas) **et** par `disponible` : contrairement au
  tableau de bord, un menu ne doit pointer que vers de vrais écrans, pas prévisualiser la roadmap.
  Trois états : déplié (280px), replié en rail à icônes (72px, bouton dans la topbar du shell), et
  recouvrant en mobile (panneau `position: fixed` + fond semi-opaque). `referentiel` (seul module à
  sous-liens pour l'instant) se déplie en accordéon simple — pas de `MatExpansionPanel` ni de
  dépendance Material, un signal suffit pour un seul groupe.
- **`layout/shell/shell.component.ts`** — enveloppe `<app-sidebar>` + `<router-outlet>`, pilote le
  seuil mobile **en JS** (`window.innerWidth < 1024`), pas en media query CSS pure : c'est le choix
  que Totalis a lui-même fait après coup, pour que le seuil de bascule JS et les règles CSS ne
  divergent jamais (la source originale documente l'incident que ça évite).
- **Pas de FontAwesome.** Totalis utilise `<app-fontawesome>` pour ses icônes de menu ; on garde ici
  `shared/module-icon/module-icon.component.ts`, qui existait déjà pour le tableau de bord — une seule
  dépendance de moins, et un seul catalogue d'icônes (`core/structure/dashboard-modules.ts`) pour les
  deux endroits où il sert, plutôt que deux systèmes d'icônes différents dans la même app.
- **Deux bugs de logique trouvés et corrigés en relisant avant tout test navigateur** (voir plus bas
  pour la raison) :
  1. Le bouton de bascule d'un groupe à sous-liens ne faisait rien tant qu'on était sur une de ses
     pages — le repli automatique par URL court-circuitait silencieusement le clic manuel. Corrigé en
     passant à une seule source de vérité (`expanded: Signal<ReadonlySet<string>>`, auto-peuplée une
     fois à l'arrivée sur la route, ensuite pleine autorité au clic).
  2. Redimensionner la fenêtre à travers le seuil mobile pouvait rouvrir le panneau tout seul plus
     tard, sur un `mobileOpen` resté vrai d'une session mobile précédente. Corrigé : `mobileOpen` se
     réinitialise à chaque franchissement du seuil, dans un sens ou l'autre.
- **Toujours non vérifié en navigateur** : l'extension Claude-in-Chrome est restée déconnectée sur
  deux sessions de suite (plusieurs tentatives à chaque fois). Deux relectures complètes du code
  (guards, signaux, CSS flex/z-index) n'ont trouvé aucun bug de plus que les deux déjà corrigés — un
  bon signe, pas une preuve. Toujours vérifié uniquement par `ng build` et lecture manuelle, pas par un
  clic réel sur le collapse/mobile/accordéon/plein-largeur. À confirmer en navigateur dès que possible
  avant de considérer ce châssis stable.

### Tableau de bord

`dashboard.component.ts` affiche maintenant une grille de **cartes horizontales** (icône à gauche,
contenu au centre, flèche ou étiquette de lot à droite) — calquée sur l'écran d'accueil réel de
Totalis (`acceuils/main-acceuil`, pattern `role-card`), pas la grille 3 colonnes à icône-en-haut
utilisée avant. `accessibleDashboardModules(roles)` (`core/structure/dashboard-modules.ts`) est
l'unique filtre, partagé avec la sidebar : un module n'apparaît **que** si `hasModuleAccess(roles,
module)` est vrai, jamais affiché puis masqué au clic. Contrairement à la sidebar, le tableau de bord
garde aussi les modules "Bientôt" (prévisualiser la roadmap a du sens ici, pas dans un menu de
navigation).

- **5 familles au survol**, pas 4 : chaîne logistique (bleu), réglementaire &amp; sécurité (rouge),
  commerce &amp; pilotage (vert), **point de vente (ambre)**, technique (gris) — barre latérale +
  icône qui se remplissent en dégradé, flèche qui glisse, exactement le pattern Totalis
  (`role-card::before`, `[data-role*="..."]`) appliqué à nos catégories plutôt qu'à des rôles.
- **Twist point de vente** : `vente-caisse` a sa propre catégorie `'caisse'` (pas un cas spécial cousu
  sur "commerce") avec l'accent ambre — Totalis colore réellement différemment les rôles
  caisse/facturation/comptable (`gradient-warning`) du reste du "commerce", on reprend cette
  distinction au lieu de l'inventer. Deuxième touche, plus discrète : une ligne pointillée façon
  déchirure de ticket sous l'en-tête de bienvenue (`.dashboard__tear`) — aucune donnée fabriquée (pas
  de faux numéro de ticket, pas de total inventé), juste un rappel visuel que ce logiciel finira par
  imprimer de vrais tickets (lot 3).
- **Carte entièrement cliquable (poste tactile)** : le titre est le vrai lien, son `::after` étend la
  zone cliquable à la carte entière (pattern "stretched link") ; les sous-liens (Produits/
  Fournisseurs) restent indépendamment cliquables par simple empilement `z-index`, pas de
  `stopPropagation()`. `:hover` restreint à `@media (hover: hover)` pour éviter l'effet « collé » après
  un tap ; `:active` donne un retour visuel immédiat. Sous-liens à 44px de hauteur minimale (WCAG
  2.5.5). Vérifié en navigateur **avant** la refonte en cartes horizontales (sur l'ancienne grille 3
  colonnes) : clic n'importe où sur une carte disponible navigue, clic sur un sous-lien va à sa propre
  destination, une carte "Bientôt" reste inerte. Le pattern est repris à l'identique sur la nouvelle
  mise en page ; à reconfirmer visuellement (voir note "non vérifié" ci-dessus).

### Largeur des écrans

`.page` (`_shared-ui.scss`, utilisé par toutes les listes/formulaires referentiel+admin) et
`.dashboard` n'ont plus de `max-width`/`margin: 0 auto` — ils prennent toute la largeur du contenu du
shell, avec seulement leur `padding` d'origine comme marge intérieure. Avant, une colonne centrée
étroite (1100px/1180px) laissait deux bandes de vide sur un écran large ou un poste tactile en kiosque,
exactement l'inverse de ce qu'un poste de vente veut. `.form-card` (760px) et `.search-bar` (480px)
gardent volontairement leur propre largeur : c'est une largeur de lecture/saisie confortable, pas un
espace à combler — les deux problèmes ne se traitent pas pareil, et cap un formulaire au lieu de
l'étirer sur 2000px reste la bonne décision indépendamment de la largeur de la page qui le contient.
`login.component` (hors châssis, carte centrée façon Totalis) n'est pas concerné — ce n'est pas un
« écran » de l'espace authentifié, c'est l'équivalent direct de l'écran de connexion de Totalis.

**Correctif après coup : `.data-table-wrap` recappé à 1100px.** Laisser `.page` pleine largeur était
la bonne décision, mais un tableau à 5-6 colonnes a une largeur de lecture naturelle, comme un
formulaire : même logique que `.form-card`/`.search-bar`. Valeur reprise telle quelle de l'ancien
`.page` (1100px).

**Vrai bug trouvé via une capture d'écran de l'utilisateur sur `admin/comptes`, pas lié à la largeur** :
les en-têtes de colonnes (IDENTIFIANT, NOM, RÔLES...) s'empilaient verticalement dans une colonne
étroite à gauche au lieu de former une ligne au-dessus des données. Cause : `table-base` (§ mixins)
applique `@include label-base` à `th`, et `label-base` — pensé pour un `<label>` de formulaire —
impose `display: block`. Sur un `<th>`, ça casse le modèle de table : le navigateur regroupe tous les
`<th>` consécutifs (devenus non `table-cell`) dans **une seule** cellule anonyme — exactement le
rendu vu en capture. Touchait les **trois** écrans de liste (produits, fournisseurs, comptes), pas
seulement celui signalé, puisque `table-base` est un mixin partagé. Corrigé par un reset explicite
`display: table-cell;` après l'inclusion de `label-base`, dans `_mixins.scss` uniquement — `label-base`
lui-même reste intact, toujours correct pour les vrais `<label>` de formulaire. Vérifié dans le CSS
compilé (`display:block` suivi de `display:table-cell` dans la même déclaration — la dernière valeur
gagne, pas de conflit de spécificité) ; **pas revérifié visuellement** (Claude-in-Chrome déconnecté sur
ce tour aussi).

**Deuxième bug trouvé via une capture d'écran, sur `admin/comptes` → Modifier** : la case à cocher
« Compte actif » flottait au centre d'une cellule trop haute, avec son libellé poussé loin à droite
(gros vide entre la case et le texte). Cause, dans `.form-field` (`_shared-ui.scss`) : le sélecteur
`input, select { @include input-base; }` n'excluait pas les cases à cocher — `input-base` (pensé pour
un champ texte) leur donne `width:100%` + padding + bordure, transformant une case de 16px en grande
boîte invisible qui pousse son libellé et gonfle la hauteur de toute la ligne. Touchait en réalité
**toute** case à cocher de l'app (y compris les rôles du même formulaire, et les checkboxes de
`produit-form` — jamais repéré avant faute d'avoir zoomé d'assez près sur un rendu précédent). Corrigé
par `input:not([type='checkbox']), select { @include input-base; }` + une règle dédiée
(`width/height:18px`, `accent-color: $color-primary`) pour les cases ; `.form-field--checkbox` reçoit
aussi `align-self: start` pour se caler en haut de sa cellule de grille comme ses voisins, plutôt que
de rester centré verticalement dans une ligne dimensionnée par un champ texte plus haut à côté. Vérifié
dans le CSS compilé (le `:not()` et la règle dédiée sont bien présents, pas de conflit) ; **pas
revérifié visuellement**.

### Identité visuelle

`src/assets/scss/_tokens.scss` et `_mixins.scss` reprennent un **sous-ensemble volontairement partiel**
du design system de Totalis (`totalis/src/assets/scss/_variables.scss` et `_mixins.scss`) — étoffé au
fil des écrans plutôt que copié d'un coup. Au départ ça ne couvrait que l'écran de connexion ; le
châssis sidebar/shell et la refonte du tableau de bord ont ajouté `$gradient-secondary/success/
warning/danger` (accent par catégorie), `$gradient-sidebar` (le "bleu de minuit" de la sidebar, un
dégradé à trois tons plutôt que `$gradient-primary` à deux, pour un aplat moins plat sur une grande
surface verticale), `$ease-out`, et le mixin `fade-in-up` (entrée décalée des cartes). Toujours pas de
copie intégrale des tokens Totalis — seulement ce que les écrans réels de ce repo utilisent.

## Documentation

- `docs/apercu-metier.md` — vue d'ensemble métier : qu'est-ce que Molecule+, à qui ça s'adresse,
  roadmap fonctionnelle par lots.
- `docs/metier-officine.md` — **référence métier détaillée** : comment fonctionne réellement une
  officine (référentiel produit, approvisionnement et réception, stock, lots et péremption, caisse et
  vente, ordonnances et stupéfiants, clients et tiers payant, alertes, rôles et droits, indicateurs).
  À lire **avant** de concevoir un module métier — les règles de gestion y sont tranchées, et les
  hypothèses non encore validées sont marquées *(à confirmer)*.
- `docs/guide-administratif.md` — aspect administratif : structure détaillée, variables d'environnement,
  comment front et back communiquent.
- `docs/reuse-totalis.md` — **carte de récupération** : module par module, ce qui existe déjà chez
  Totalis (`E:\git\totalis\totalis` et `totalis-backend`, repos voisins) et vaut la peine d'être
  adapté, ce qui est un anti-pattern à éviter, et ce qui est un vrai vide à construire de zéro. À
  consulter avant d'attaquer un nouveau lot, jamais après.

Mets ces quatre docs à jour en même temps que le code, pas après coup. En particulier : toute règle de
gestion décidée (ou invalidée par un pharmacien) se note dans `metier-officine.md` avant d'être codée,
et toute décision de récupération/adaptation de code Totalis se note dans `reuse-totalis.md`.
