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

### État actuel (authentification, `referentiel`, `admin`, `approvisionnement`, `vente-caisse`, `parametres`)

transversal), `approvisionnement` (commandes fournisseur + réception avec lots/péremption/mouvements
de stock, lot 2), `vente-caisse` (session de caisse + vente au comptoir FEFO + annulation, lot 3 —
voir `docs/metier-officine.md` §16 et §4, § dédiée plus bas) et `parametres` (identité de l'officine +
fiscalité globale, transversal comme `admin`, plus l'écran `/profil` personnel hors `MODULE_ACCESS`).
L'écran de vente a été **maquetté avant d'être codé** (`docs/maquettes-vente.md`, piste « scan
d'abord » retenue) — seule exception à la règle générale de ce repo de concevoir directement en code,
parce que c'est le cœur du produit (§8) et qu'une disposition tranchée après coup aurait contredit le
modèle de données. Pas de NgRx store branché, pas des modules suivants (ordonnances/stupéfiants au-delà
des garde-fous déjà posés) — ces fondations seront posées au fur et à mesure, pas par anticipation.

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
│   ├── approvisionnement/          # module commandes fournisseur + réception (lot 2)
│   │   ├── commandes/commande-list, commande-form, commande-detail, reception
│   │   └── approvisionnement.routes.ts
│   ├── stock-lots/                 # écran de consultation des lots/mouvements (voir § dédiée)
│   │   ├── lots/lot-list, lot-detail
│   │   ├── livraisons/livraison-list, livraison-detail
│   │   ├── inventaires/inventaire-list, inventaire-form, inventaire-detail
│   │   └── stock-lots.routes.ts
│   ├── vente-caisse/                # session de caisse + vente au comptoir FEFO (lot 3, voir § dédiée)
│   │   ├── vente-accueil, vente-comptoir, vente-list, vente-detail
│   │   ├── session-list, session-detail
│   │   └── vente-caisse.routes.ts
│   ├── parametres/                 # identité de l'officine + fiscalité globale (voir § dédiée)
│   │   ├── centre, fiscalite
│   │   └── parametres.routes.ts
│   ├── profil/profil.component.ts  # mot de passe, thème, langue — personnel, hors MODULE_ACCESS
│   ├── layout/                     # châssis persistant de l'espace authentifié
│   │   ├── shell/shell.component.ts   # sidebar + <router-outlet>, collapse/mobile
│   │   └── sidebar/sidebar.component.ts # nav par rôle, "bleu de minuit" façon Totalis
│   ├── app.config.ts            # providers (router, http, i18n)
│   └── app.routes.ts            # '/connection' (hors châssis), puis châssis → dashboard/profil/referentiel/admin/approvisionnement/stock-lots/vente-caisse/parametres
├── core/
│   ├── interceptor/auth.interceptor.ts
│   ├── guard/
│   │   ├── authenticated.guard.ts
│   │   ├── module-access.guard.ts
│   │   └── roles.guard.ts                     # grain plus fin qu'un module entier (voir § approvisionnement)
│   ├── structure/
│   │   ├── role.ts, module-access.ts        # rôles + matrice de permissions (voir § suivant) ; role.ts expose aussi hasAnyRole()
│   │   ├── dashboard-modules.ts               # catalogue des modules — partagé dashboard + sidebar
│   │   ├── produit-labels.ts, fournisseur-labels.ts
│   │   ├── commande-fournisseur-labels.ts, emplacement-labels.ts
│   │   ├── lot-labels.ts, mouvement-stock-labels.ts
│   │   ├── approvisionnement-roles.ts          # ROLES_GESTION_COMMANDES (Titulaire/Gestionnaire)
│   │   ├── vente-caisse-roles.ts                 # ROLES_ANNULATION_VENTE, ROLES_FERMETURE_SESSION_AUTRUI, ROLES_DISPENSATION
│   │   └── vente-caisse-motifs.ts                # liste fermée des motifs de levée d'un blocage ordonnance (F9, comptoir)
│   └── types/
│       ├── User.ts                            # UserLoad (+ theme/langue) + UserCreateInput/UserUpdateInput (module admin)
│       ├── Produit.ts, Fournisseur.ts
│       ├── CommandeFournisseur.ts, Lot.ts, MouvementStock.ts, Reception.ts
│       ├── TypePaiement.ts, SessionCaisse.ts, Vente.ts
│       ├── Parametre.ts                       # Logo + Parametre/ParametreInput (identité officine, TVA par défaut)
│       └── Import.ts                          # RapportImport — reflet du rapport POST /<module>/import
├── services/
│   ├── core/auth.service.ts, feedback.service.ts, theme.service.ts, profil.service.ts
│   │   # feedback.service.ts : bandeau de succès, voir § UX transverses ; theme.service.ts : pose/retire
│   │   # [data-theme] sur <html> ; profil.service.ts : mot de passe + préférences en libre-service
│   ├── referentiel/produit.service.ts, fournisseur.service.ts  # CRUD + importer(csv)
│   ├── admin/compte.service.ts
│   ├── approvisionnement/commande-fournisseur.service.ts        # CRUD + envoyer/annuler/clore/receptionner
│   ├── stock-lots/lot.service.ts, mouvement-stock.service.ts, livraison.service.ts, inventaire.service.ts  # lecture seule (inventaire : + création)
│   ├── vente-caisse/type-paiement.service.ts, session-caisse.service.ts, vente.service.ts, vente-attente.service.ts
│   └── parametres/parametre.service.ts         # get/update + appliquerTauxTVA() (action séparée, voir § dédiée)
├── shared/
│   ├── module-icon/module-icon.component.ts  # les icônes de module, un seul endroit (dashboard + sidebar)
│   ├── csv-import/csv-import.component.ts     # bouton import + modèle + rapport, générique (voir § referentiel)
│   ├── aide/aide-bouton.component.ts, aide-dialog.component.ts  # rond "?" + mat-dialog, voir § dédiée
│   ├── retour/retour-bouton.component.ts  # flèche "<" à gauche du titre des écrans enfants, voir § dédiée
│   ├── confirm/confirm-dialog.component.ts, confirm.service.ts  # mat-dialog générique, remplace confirm() natif, voir § dédiée
│   ├── import-fichier/import-fichier.component.ts  # import .xlsx/.xls générique (exceljs), voir § approvisionnement
│   └── pagination/pagination.component.ts   # nav + sélecteur de taille (10/25/50/100), les écrans de liste
├── assets/scss/                 # _theme-vars.scss (3 thèmes, CSS vars, @use-é SEULEMENT par styles.scss) +
│                                 # _tokens.scss + _mixins.scss (Totalis) + _shared-ui.scss (chrome générique)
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

### Aide contextuelle par écran — `shared/aide/`

Chaque écran porte un petit rond « ? » à côté de son titre, qui ouvre un `mat-dialog` expliquant
l'écran en langage simple (pas de documentation technique) pour l'utilisateur final — un pharmacien ou
un caissier, pas un développeur. Deux composants génériques, même esprit que `shared/module-icon` et
`shared/csv-import` (sans aucune règle métier, l'écran appelant passe son propre texte) :

- `shared/aide/aide-bouton.component.ts` — le rond « ? » lui-même (`@Input() titre`,
  `@Input() paragraphes: string[]`), ouvre `AideDialogComponent` via `MatDialog.open(...)`.
- `shared/aide/aide-dialog.component.ts` — le contenu du dialogue, reçoit `{ titre, paragraphes }` via
  `MAT_DIALOG_DATA`.

**`@angular/material` était déjà une dépendance** (utilisée pour `MatIconModule` sur l'écran de
connexion, `provideAnimations()` déjà posé dans `app.config.ts`) — aucune installation supplémentaire.
Mais l'app n'a **aucun thème Material chargé** (`styles.scss` n'inclut ni `@use '@angular/material' as
mat'` ni `mat.core()`) : seul le mécanisme de `MatDialog` est réutilisé (overlay, fond assombri, échap
pour fermer, piège de focus) — `node_modules/@angular/cdk/overlay-prebuilt.css` a été ajouté aux
`styles` d'`angular.json` (build et test) pour que l'overlay s'affiche correctement, mais tout le
contenu du dialogue (titre, texte, bouton Fermer) est stylé avec les classes/tokens déjà utilisés
partout ailleurs (`.btn-primary`, tokens de `_tokens.scss`), **pas** `mat-button`/`mat-dialog-title` —
volontairement, pour ne pas faire cohabiter deux langages visuels dans l'app.

Textes traduits comme le reste de l'app (`SHARED.AIDE.FERMER`, puis `<NAMESPACE>.AIDE_LISTE`/
`AIDE_FORM`/`AIDE` par écran dans chaque section de `fr.json`/`en.json`) — chaque composant résout ses
clés via `| translate` avant de les passer en `@Input()`, le dialogue lui-même ne connaît aucune clé
i18n. Posé sur les 11 écrans existants (dashboard, référentiel ×4, admin ×2, approvisionnement ×4) ;
tout nouvel écran doit faire pareil dès sa création, pas après coup. Vérifié en navigateur : ouverture/
fermeture sur un titre fixe (`REFERENTIEL.PRODUITS.TITLE`) et sur un titre dynamique (nom du fournisseur
dans `commande-detail`), fond assombri et positionnement corrects sans thème Material chargé.

**Appliqué mécaniquement, pas seulement documenté** : `.claude/settings.json` (committé, pas
`settings.local.json`) pose un hook `PostToolUse` sur `Write|Edit` qui exécute
`.claude/hooks/check-aide-bouton.ps1` après chaque écriture — le script lit le fichier modifié, et s'il
s'agit d'un `*.component.html` sous `src/app` qui ressemble à un écran (`class="page"` + `<h1`) mais
**sans** `app-aide-bouton`, il renvoie un retour bloquant à Claude (et un message visible pour
l'utilisateur) plutôt que de laisser l'oubli passer inaperçu. Vérifié en conditions réelles : retirer
temporairement le composant de `produit-list.component.html` puis le modifier via l'outil d'édition a
immédiatement déclenché l'avertissement ; le remettre ne déclenche plus rien.

### Flèche de retour sur les écrans enfants — `shared/retour/`

Tout écran "enfant" (formulaire, détail, réception — jamais une liste ni le tableau de bord, qui sont
le point d'entrée de leur module) porte une flèche `<` à gauche de son titre, qui ramène à l'écran
parent logique : `produit-form`/`fournisseur-form`/`compte-form` → la liste correspondante ;
`commande-form` → la commande éditée si on modifiait (`idEdition`), sinon la liste si on en créait une
nouvelle ; `commande-detail` → la liste des commandes ; `reception` → le détail de la commande (pas la
liste — on y réceptionne une commande précise). `shared/retour/retour-bouton.component.ts` est
générique comme `shared/aide` : un seul `@Input() vers` (routerLink-compatible), aucune règle métier,
chaque écran fournit sa propre destination (voir `retourVers()` dans `commande-form.component.ts` pour
le cas conditionnel).

**Cette flèche reprend littéralement l'ancienne icône de repli de la sidebar** (`M15 6l-6 6 6 6`) — pour
éviter que les deux significations ("revenir en arrière" vs "replier le menu") ne se confondent sur un
même écran, `layout/shell/shell.component.html` a changé l'icône de son bouton de repli pour un
pictogramme "panneau latéral" (rectangle + trait vertical), identique dans les deux états replié/déplié
(plus besoin de variante gauche/droite). Vérifié en navigateur : la flèche de `produit-form` ramène
bien à `/referentiel/produits`, celle de `commande-detail` à la liste des commandes, le bouton de
repli de la sidebar affiche la nouvelle icône et fonctionne toujours (testé replié puis redéplié).

### Confirmation avant action destructive — `shared/confirm/`

Remplace les `confirm()` natifs du navigateur (non stylés, et dont la fermeture par un clic
programmatique n'est pas toujours fiable — voir le « piège de clic natif » noté § `vente-caisse` plus
bas) par un unique `mat-dialog` générique, même mécanique que `shared/aide` : on réutilise `MatDialog`
pour son overlay/fond assombri/piège de focus/échap-pour-fermer, pas pour son thème — toujours aucune
classe `mat-*` dans le rendu, juste `.btn-primary`/`.btn-danger`/`.btn-secondary` déjà existants.

- `shared/confirm/confirm-dialog.component.ts` — le contenu du dialogue (`ConfirmDialogData` :
  `message` obligatoire, `titre`/`confirmerLabel`/`annulerLabel` optionnels avec un repli traduit,
  `danger` pour colorer le bouton de confirmation en rouge plutôt qu'en vert primaire). Ferme avec
  `true`/`false`, jamais `undefined` — Échap et le clic sur le fond assombri comptent comme « non ».
- `shared/confirm/confirm.service.ts` — `ConfirmService.demander(data): Observable<boolean>`, point
  d'entrée unique pour tout appelant (pas de composant à instancier soi-même).
- `.btn-danger` ajouté à `_shared-ui.scss` (même forme que `.btn-primary`, `$gradient-danger`) —
  jusqu'ici aucune action du repo n'avait besoin d'un bouton rouge, seulement de badges.
- Posé sur les 6 `confirm()` qui existaient (désactivation produit/fournisseur/compte, annulation/
  clôture de commande fournisseur, abandon d'un ticket en cours sur `vente-comptoir`) — tout nouveau
  besoin de confirmation doit passer par ce service, plus jamais par `confirm()` natif.
  `vente-detail.component.ts` garde en revanche `prompt()` pour le motif d'annulation d'une vente : ce
  service ne couvre que oui/non, pas une saisie de texte.
- **Vérifié par relecture + `tsc --noEmit`** (compilation propre) — vérification visuelle en
  navigateur non faite dans cette passe (une instance `ng serve` de l'utilisateur tournait déjà en
  parallèle, pour ne pas lancer de deuxième compilation concurrente).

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

### Module `approvisionnement` (lot 2 — commandes fournisseur & réception)

Construit à partir de `docs/metier-officine.md` §5 (`commande fournisseur`, `réception`) et §6/§7
(`stock` : le **journal de mouvements comme source de vérité**, le **lot** comme unité de traçabilité).
Premier module qui écrit dans une vraie collection de stock (`Lot`/`MouvementStock`) — le modèle de
données posé ici conditionne tous les modules suivants (vente, inventaire, stupéfiants).

- **Routes** `/approvisionnement/commandes[/nouvelle|:id|:id/modifier|:id/reception]`, lazy-loadées via
  `approvisionnement.routes.ts`, parent chargé depuis `app.routes.ts` avec `canActivate:
  [moduleAccessGuard(ModuleName.APPROVISIONNEMENT)]` (niveau `'any'`, module n'ayant qu'un niveau
  `ecriture` dans la matrice). `dashboard-modules.ts` pointe désormais `routerLink: ['/approvisionnement/
  commandes']` (plus de `lotLabel: 'Lot 2'`) — sidebar et tableau de bord le reflètent automatiquement
  via `accessibleDashboardModules()`, aucun code dédié n'était nécessaire là.
- **Grain de rôle plus fin qu'un module entier** : la matrice §4 distingue « Commandes fournisseur »
  (Titulaire/Gestionnaire seulement) de « Réception de livraison » (Titulaire/Adjoint/Préparateur/
  Magasinier/Gestionnaire) — deux permissions réelles dans le seul niveau `ecriture` que
  `MODULE_ACCESS.approvisionnement` sait exprimer. Nouveau primitif symétrique au backend
  (`requireRoles` comme « échappatoire pour un contrôle hors MODULE_ACCESS ») : `role.ts` expose
  `hasAnyRole()`, `core/structure/approvisionnement-roles.ts` définit `ROLES_GESTION_COMMANDES`
  (Titulaire/Gestionnaire), et `core/guard/roles.guard.ts` (`rolesGuard(...roles)`, même forme que
  `moduleAccessGuard`) protège `commandes/nouvelle` et `commandes/:id/modifier`. Les composants
  masquent en plus les boutons correspondants via un `peutGererCommandes()` local — même pattern que
  `peutEcrire()` dans `referentiel`, la réception elle-même reste ouverte à tout le niveau `ecriture`.
- **Données** : `CommandeFournisseur` (lignes produit/quantité/prix, state machine de statut
  `brouillon→envoyee→partiellement_livree/livree→soldee`, plus `annulee`), `Lot` (identité seule —
  produit, n° de lot, péremption, prix d'achat réel — **jamais de quantité**, même règle que `Produit`)
  et `MouvementStock` (journal append-only, quantité signée, aucune route d'édition n'existe). La
  réception accepte **n lots par ligne de commande** (`{ lignes: [{ produit, lots: [...] }] }`) — §5.4
  prévient explicitement que c'est la contrainte de modélisation la plus facile à rater au départ.
- **UI** : composants standalone, mêmes conventions `_shared-ui.scss` que `referentiel`
  (`.page`/`.data-table`/`.form-card`/`.form-field`). Nouveaux badges `.badge--info`/`.badge--warning`/
  `.badge--danger` ajoutés pour les 6 statuts de commande (succès/muted seuls ne suffisaient plus).
  `reception.component.ts` marque `datePeremption` requis seulement si `produit.rayon === 'medicament'`
  (§5.4, « à confirmer par rayon » — pas une règle universelle) et affiche les avertissements
  (péremption proche, marge négative) renvoyés par l'API sans jamais bloquer la validation dessus.
- **PMP (prix moyen pondéré)** recalculé côté backend à chaque lot reçu, jamais le prix de vente — une
  marge qui deviendrait négative est juste un avertissement affiché, pas une correction silencieuse
  (§5.5). Voir `molecule-plus-back/CLAUDE.md` pour la formule exacte et le contrat de l'endpoint de
  réception.
- **AuditLog** étendu à ce module : création de commande, chaque transition de statut, et chaque
  recalcul de PMP sur `Produit` écrivent une entrée — même collection que le module admin.
- Vérifié en conditions réelles (navigateur + comptes `seed:dev-roles`, après un redémarrage du serveur
  de dev — voir note ci-dessous) : création d'une commande, envoi, réception partielle sur 2 produits
  (statut → partiellement livrée), réception du reliquat (→ livrée), clôture refusée tant que du stock
  reste dû, annulation refusée (`409`) dès qu'un lot est arrivé ; rôle `MAGASINIER` voit la liste et
  peut réceptionner mais n'a ni bouton « Nouvelle commande » ni actions de cycle de vie sur le détail ;
  rôle `CAISSIER` n'a accès à rien du module, ni dans la navigation ni par URL directe.
- **Import Excel du bon de livraison, avec rapprochement et correction** — `shared/import-fichier/
  import-fichier.component.ts` (générique comme `shared/csv-import`, mais lit un fichier binaire
  .xlsx/.xls via la librairie `exceljs` plutôt que du texte brut : émet des lignes déjà structurées,
  `Record<string, string | number | Date>`) posé sur l'écran `reception.component.ts`. Le rapprochement
  (`rapprocherLigne`) est **volontairement limité aux lignes de la commande en cours**, jamais tout le
  catalogue — le scénario normal est "le fournisseur livre ce qui a été commandé" ; une ligne du
  fichier qui ne correspond à rien est signalée "non trouvée" et simplement ignorée, à ajouter à la
  main si besoin. Priorité de rapprochement : code-barres/code interne exact, puis nom exact, puis
  correspondance partielle (texte normalisé minuscule/sans accents) — plusieurs candidats → "ambiguë",
  jamais un choix arbitraire. **Correction inspirée de Totalis** (`totalis/src/app/modules/
  pharmacie_intern/pharmacy_gestion/livraison-medicament/`, qui a un assistant d'import similaire) :
  son principe clé repris ici est que la correction ne laisse jamais taper du texte libre, seulement
  choisir parmi des références réelles (ici, un `<select>` listant les lignes de la commande, ou
  "ignorer cette ligne") — adapté à notre échelle (quelques lignes par commande, pas un catalogue
  entier, donc un simple menu déroulant plutôt qu'une recherche floue). Une fois validé
  (`validerImport()`), chaque ligne rapprochée pousse un lot dans le tableau manuel déjà existant
  (`ajouterLot`), rempli au lieu de vide — **zéro nouvel endpoint backend, zéro nouvelle logique de
  stock** : le même contrat `POST /commandes-fournisseur/:id/reception` déjà construit et testé
  s'applique tel quel, le fichier ne fait qu'accélérer la saisie.
- **Dépendance `exceljs` choisie plutôt que `xlsx` (SheetJS)**, bien que Totalis utilise cette dernière
  pour son propre import : `xlsx@0.18.5` (seule version publiée sur le registre npm public) porte deux
  failles HIGH connues (pollution de prototype, ReDoS) sans correctif disponible via `npm install` —
  SheetJS a arrêté d'y publier les versions patchées. `exceljs` n'a qu'une vulnérabilité MODERATE
  (transitive, via `archiver`/`uuid`) et est déjà une dépendance de `molecule-plus-back` par ailleurs.
  `allowedCommonJsDependencies: ["exceljs"]` ajouté à `angular.json` (c'est un paquet CommonJS, pas
  ESM — avertissement de build attendu, pas une erreur). Le chunk lazy `reception-component` grossit
  significativement (~965 Ko brut, ~223 Ko transféré) à cause des dépendances internes d'`exceljs`
  (support zip/stream du format .xlsx) — chargé uniquement à la navigation vers cet écran, pas dans le
  bundle initial.
- Vérifié en conditions réelles (navigateur, commande réelle `envoyee` à 2 lignes) : fichier `.xlsx` de
  test à 4 lignes (date Excel réelle + date texte `dd/mm/yyyy`, un nom exact, un nom partiel "Paracetamol"
  sans "500mg", un produit absent de la commande) → rapprochement correct des 3 lignes valides (statuts
  "Rapprochée"/"Rapprochée"/"Rapprochée"), ligne absente correctement signalée "Non trouvée" et
  ignorée par défaut ; après "Valider l'import", les 3 lots apparaissent préremplis et modifiables dans
  le formulaire manuel existant ; réception soumise avec succès, 3 lots créés, PMP recalculé, et
  l'avertissement de marge négative déjà existant s'est déclenché correctement sur le lot au prix
  laissé vide dans le fichier (confirmant que le reste du pipeline de réception, inchangé, fonctionne
  identiquement que les lots viennent d'un import ou d'une saisie manuelle).

- **Piège de dev rencontré, pas un bug applicatif** : après l'ajout de ce module (nouveaux dossiers
  `src/app/approvisionnement/`, `src/services/approvisionnement/`, `src/services/stock-lots/`), le
  serveur `ng serve` déjà démarré ne détectait pas les nouvelles routes lazy-loadées — toute navigation
  vers `/approvisionnement/...` retombait silencieusement sur `/connection` (aucune erreur console,
  aucune requête réseau, le routeur ne trouvait simplement pas la route et retombait sur le `**` du
  wildcard). Un redémarrage complet du serveur de dev (pas un simple hot-reload) a suffi à le résoudre.
  À garder en tête : un **nouvel arbre de routes lazy-loadées entier** (pas juste un fichier édité) peut
  nécessiter un redémarrage du serveur Vite/`ng serve`, contrairement à l'édition d'un fichier existant.

**Extension : détection du besoin et réception contrôlée.** Demandés après un état des lieux explicite
("Need detection, purchase orders, controlled receiving qu'est-ce qui nous manque ?") face à la
description du module dans le tableau de bord — deux des trois piliers promis n'étaient que
partiellement construits :

- **`/approvisionnement/reassort`** (`reassort-list`, nouveau) — détection du besoin « sur seuil »
  (§5.2, chemin 2 des 3 prévus ; le 3e, proposition calculée sur ventes moyennes, reste hors de portée
  tant que la vente n'existe pas, lot 3). Écran de lecture seule, paginé comme tous les autres (voir
  §Pagination) : `ReassortService.listPagine()` → `GET /commandes-fournisseur/reassort` (backend, voir
  `molecule-plus-back/CLAUDE.md`). Pas de sous-lien sidebar (les sous-liens de `dashboard-modules.ts`
  n'ont pas de filtrage par rôle fin, seulement par module) — exposé à la place via un bouton « Liste de
  réassort » sur `commande-list`, gardé par le même `peutGererCommandes()` déjà utilisé pour « Nouvelle
  commande », cohérent avec la garde backend (`TITULAIRE`/`GESTIONNAIRE`). Route protégée en plus par
  `rolesGuard(...ROLES_GESTION_COMMANDES)`. Vérifié en navigateur (produit forcé sous son
  `stockMinimum` via l'API) et par rôle (`MAGASINIER`/`CAISSIER` → `403`).
- **Réception contrôlée** (`reception.component.ts`/`.html`) — trois contrôles de conformité ajoutés
  par lot, chacun pouvant refuser ce lot précis sans bloquer les autres lots du même bon de livraison
  (§5.4 points 1/3/4) : case à cocher « Chaîne du froid respectée » (colonne affichée seulement si
  `ligne.produit.chaineDuFroid`, d'où l'ajout de ce champ à la projection populate du détail de
  commande, backend), case « État du colis conforme », et péremption : sous 180 jours (`medicament`
  seulement), un avertissement rouge + une case « J'accepte ce lot malgré une péremption inférieure à
  6 mois » apparaissent **avant soumission** (calcul client dupliqué du calcul serveur, `joursAvant
  Peremption()`/`peremptionTropCourte()` — juste pour l'affichage, jamais pour décider seul : le
  serveur refuse réellement si la case n'est pas cochée). Les trois champs sont optionnels dans
  `ReceptionInput` (omis = conforme) — rétrocompatible avec tout appel déjà existant. Résultat affiché
  en deux tableaux désormais : « Lots créés » (inchangé) et un nouveau « Lignes refusées » (produit,
  n° de lot, motif traduit via `motifLabelKey()` — mapping explicite objet, pas une transformation de
  chaîne sur le `motif` camelCase renvoyé par l'API). Vérifié en navigateur bout en bout : lot à
  péremption courte (J-29) soumis sans cocher la confirmation → refusé, affiché dans « Lignes
  refusées » avec le bon motif ; côté API, lot à chaîne du froid rompue + lot à péremption courte
  refusé + lot à péremption courte accepté via contournement + lot normal dans la même requête →
  statut de commande et `quantiteRecue` reflètent uniquement les deux lots acceptés, entrée `AuditLog`
  du contournement confirmée en base ; réception entièrement refusée → commande et stock strictement
  inchangés (vérifié directement, aucune `Livraison` créée).

### Module `stock-lots` (écran de consultation)

Contrairement aux modules précédents, `stock-lots` n'a **pas de « lot » dédié** dans le découpage de
`metier-officine.md` §16 — §6/§7 (stock, lots, péremption) sont étalés sur plusieurs lots futurs (FEFO
→ lot 3 vente, alertes de péremption → lot 4, destruction/transferts/inventaire → lot 5). Ce qui a été
construit ici est volontairement plus modeste : un **écran de consultation en lecture seule** des
`Lot`/`MouvementStock` déjà créés par le module approvisionnement — avant ça, rien ne permettait de
voir ce qui existait en base sans passer par l'API directement.

- **Routes** `/stock-lots/lots[/:id]`, lazy-loadées via `stock-lots.routes.ts`, gardées par
  `moduleAccessGuard(ModuleName.STOCK_LOTS)` (niveau `'any'`) sur la route parente — aucune route
  d'écriture, cohérent avec le périmètre « consultation » de ce lot.
- **`lot-list`** : liste de tous les lots, recherche libre sur le produit (nom/code interne) +
  filtre par statut. Chaque ligne affiche la quantité (calculée côté serveur, jamais stockée — voir
  §6.2) et un badge de proximité de péremption **distinct** du badge de statut (J-30/J-90, paliers
  §7.3) — purement informatif à l'affichage : rien ne fait automatiquement basculer `statut` vers
  `perime` pour l'instant, aucune tâche planifiée n'existe (lot 4/5).
- **`lot-detail`** : identité complète du lot + historique de ses mouvements (type, quantité signée,
  emplacement, utilisateur, et un lien vers le document d'origine — seul `CommandeFournisseur` existe
  comme type de document à ce jour). C'est directement la mécanique attendue par §14 pour répondre à un
  rappel de lot : « qu'est-ce qu'il me reste, à qui l'ai-je vendu » (la deuxième question reste sans
  réponse tant que la vente n'existe pas, lot 3).
- **Backend** : `GET /api/lots` et `GET /api/lots/:id` recalculent `quantite` via une agrégation sur
  `MouvementStock` groupée par lot (une seule requête, pas une par lot) — jamais une valeur stockée sur
  le document `Lot`. `GET /api/lots` accepte désormais `q` (recherche libre, résout d'abord les produits
  correspondants puis filtre les lots par leurs ids) en plus de `produit`/`statut`. `GET
  /api/mouvements-stock` peuple maintenant `utilisateur` (nom) — simple ajout de populate, pas de
  changement de contrat.
- Vérifié en conditions réelles (navigateur, comptes `seed:dev-roles`) : liste affichant les 9 lots déjà
  créés par les tests du module approvisionnement avec quantités correctes, recherche par nom de
  produit filtrant bien, détail d'un lot affichant son historique avec nom d'utilisateur résolu et lien
  fonctionnel vers la commande d'origine, rôle `CAISSIER` (absent de `MODULE_ACCESS.stock-lots`)
  redirigé vers `/dashboard` et sans entrée dans la sidebar.

**Extension : `/stock-lots/livraisons` et `/stock-lots/inventaires`.** Demandés directement par
l'utilisateur après une critique côté client des écrans existants — deux besoins distincts, tous deux
rattachés à ce module plutôt qu'à `approvisionnement` (même nature « consultation/historique » que
`lot-list`/`lot-detail`, même garde `STOCK_LOTS`) :

- **Livraisons** (`livraison-list`/`livraison-detail`) : historique des réceptions. Chaque appel réussi
  à `POST /commandes-fournisseur/:id/reception` crée désormais un en-tête `Livraison` (reçu historique
  gelé — `commandeFournisseur`, `fournisseur`, `dateReception`, `utilisateur`, `lots[]` avec quantité/
  péremption/prix/emplacement figés au moment de la réception) — voir `molecule-plus-back/CLAUDE.md`
  pour le détail et pourquoi ce n'est pas l'anti-pattern « quantité sur la fiche ». **Décision actée
  avec l'utilisateur : pas de reconstruction rétroactive** — les réceptions de test déjà en base avant
  l'ajout de ce document n'apparaissent pas dans la liste, l'historique démarre à partir de maintenant.
- **Inventaire** (`inventaire-list`/`inventaire-form`/`inventaire-detail`) : comptage physique (saisie
  manuelle ligne par ligne **ou** import Excel via `shared/import-fichier`, même composant générique
  que la réception) comparé à la quantité calculée (même agrégation que `GET /api/lots`). **Scope
  explicitement réduit à la comparaison pour cette première version** — décision actée avec
  l'utilisateur, symétrique au choix déjà fait pour l'écran de consultation `stock-lots` lui-même :
  `metier-officine.md` §6.4 prévoit une étape de validation par un rôle différent du compteur qui
  génère des mouvements d'ajustement, **pas construite ici**. L'écriture (`POST /api/inventaires`) est
  gardée par le niveau `ecriture` de `STOCK_LOTS`, qui correspond déjà très exactement à la ligne
  « Comptage d'inventaire » de la matrice §4 (Titulaire/Adjoint/Préparateur/Magasinier) — vérifié avant
  de coder, aucun nouveau groupe de rôles à inventer. Le rapprochement Excel porte sur **tout le
  catalogue** (contrairement à celui de la réception, volontairement limité aux lignes d'une commande)
  puisqu'un inventaire n'a pas de périmètre de produits prédéfini.
- **Sidebar** : `dashboard-modules.ts` donne maintenant trois `subLinks` à `STOCK_LOTS` (Lots /
  Livraisons / Inventaire) — le composant sidebar était déjà générique sur `subLinks` (seul
  `referentiel` en avait jusqu'ici), aucune modification du composant lui-même n'a été nécessaire.
- **Bug trouvé en écrivant la correction d'import de l'inventaire, puis corrigé rétroactivement dans
  la réception existante** : `reception.component.ts` (`validerImport()`) vidait tout le tableau de
  correction d'import en un seul geste, y compris les lignes encore « ambiguës » ou « non trouvées »
  jamais traitées par le pharmacien — perte silencieuse de lignes du bon de livraison sans aucun
  avertissement. Corrigé dans les deux écrans : seules les lignes rapprochées ou explicitement
  « ignorées » sont retirées du tableau ; une ligne encore ambiguë/non trouvée reste affichée pour
  correction. Trouvé en se relisant soi-même avec un œil de client exigeant, pas en testant en
  navigateur.
- **Deux bugs backend corrigés au passage** (trouvés par la même relecture, dans `GET /api/lots`,
  réutilisé tel quel pour la recherche de `inventaire.js`) : recherche libre `q` non échappée avant
  `new RegExp()` (plantait en 500 sur un terme contenant une parenthèse — fréquent en pharma), et
  `produit`+`q` passés ensemble écrasaient silencieusement l'un l'autre au lieu de s'intersecter.
  Appliqué aussi à `produit.js`/`fournisseur.js`, qui avaient le même défaut de recherche non échappée.
  Détail dans `molecule-plus-back/CLAUDE.md`.
- **Vérifié en navigateur depuis** (voir la section suivante) : bandeau de succès après modification
  d'un produit, confirmation (annulée puis acceptée) avant désactivation. **Toujours non confirmé
  visuellement** : le rapprochement Excel de l'inventaire et son `<select>` de correction — seulement
  `npm run build` et relecture manuelle à ce stade.

### Module `vente-caisse` (lot 3 — vente au comptoir & caisse)

Construit à partir de `docs/metier-officine.md` §8 (« le cœur du produit ») et de la session de
planification dédiée (`AskUserQuestion` sur déconditionnement/vente en attente/moyens de paiement/
FEFO — voir `docs/reuse-totalis.md#vente-caisse--pos-session-de-caisse-paiement` pour le détail de la
relecture `typePayment.js` qui a tranché la forme du catalogue de paiement). Premier module 100%
greenfield côté Totalis (aucun modèle de session de caisse là-bas).

- **Routes** `/vente-caisse[/comptoir|/ventes[/:id]|/sessions[/:id]]`, lazy-loadées via
  `vente-caisse.routes.ts`, parent gardé par `moduleAccessGuard(ModuleName.VENTE_CAISSE)` (niveau
  `'any'`) dans `app.routes.ts` — pas de `rolesGuard` supplémentaire sur les routes : contrairement à
  l'approvisionnement, les permissions fines (annulation, fermeture de la session d'autrui,
  dispensation sur ordonnance) dépendent de données chargées à l'exécution (statut de la vente,
  propriétaire de la session), pas de la route elle-même — vérifiées côté serveur et masquées
  côté client composant par composant (`peutAnnuler()`, `peutFermer()`), même pattern que
  `peutGererCommandes()` déjà établi.
- **`core/structure/vente-caisse-roles.ts`** (miroir d'`approvisionnement-roles.ts`) :
  `ROLES_ANNULATION_VENTE` (Titulaire/Adjoint), `ROLES_FERMETURE_SESSION_AUTRUI` (+ Préparateur),
  `ROLES_DISPENSATION` (mêmes trois — produit à ordonnance obligatoire sans rôle habilité → vente
  refusée).
- **`vente-accueil`** : point d'entrée du module. Vérifie `GET /sessions-caisse/courante` — une
  session ouverte existe → redirection directe vers `comptoir` ; sinon formulaire d'ouverture
  (poste, fond de caisse). Mêmes conventions que les redirections déjà posées sur `reception.component.ts`
  selon l'état de la commande.
- **`vente-comptoir`** : l'écran de vente lui-même. Recherche produit (réutilise le pattern de
  recherche de `produit-list`/`lot-list`), panier de lignes avec quantité éditable, motif obligatoire
  en ligne pour un produit `ordonnanceObligatoire`, panneau de paiement à *n* lignes
  (`typePaiement`/`montant`/`montantRecu`) chargé depuis `GET /types-paiement`. `estEspeces()` (via
  `CODE_ESPECES`) conditionne l'affichage de la colonne « Montant reçu »/rendu — ce champ ne sert
  qu'à l'affichage, jamais validé contre `montant` côté serveur. `peutValider()` exige un panier non
  vide et `totalPaiements() === total()` exactement.
- **`vente-list`/`vente-detail`** : historique paginé + vue ticket (produits, paiements, rendu,
  `window.print()`). `peutAnnuler()` = vente `finalisee` ET rôle dans `ROLES_ANNULATION_VENTE` ;
  `annuler()` utilise `prompt()` natif (motif obligatoire) plutôt qu'un formulaire dédié — cohérent
  avec l'usage déjà fait d'un `confirm()` natif pour les désactivations (§UX transverses), un motif
  d'annulation étant tout aussi ponctuel.
- **`session-list`/`session-detail`** : historique paginé (badge d'écart succès/avertissement/neutre
  selon `ecartTotal`) + détail avec formulaire de fermeture (une ligne par `TypePaiement`, montant
  laissé vide = non utilisé, filtré avant l'envoi) et, une fois fermée, le tableau de rapprochement
  théorique/compté. `comptePourLigne()` fait correspondre les deux tableaux par id de type de paiement,
  jamais par position — les deux ne sont pas garantis dans le même ordre.
- **Dashboard & sidebar** : `VENTE_CAISSE` passe de `{lotLabel:'Lot 3', routerLink:null}` à
  `{lotLabel:null, routerLink:['/vente-caisse'], subLinks:[Comptoir, Historique des ventes, Sessions
  de caisse]}` — même pattern que `stock-lots`/`referentiel`.
- **Deux bugs trouvés en vérifiant la fermeture de session en navigateur, corrigés côté backend** (détail
  complet dans `molecule-plus-back/CLAUDE.md` §vente-caisse) : le tableau de rapprochement
  n'affichait aucune ligne pour un moyen de paiement compté mais jamais vendu pendant la session
  (l'écart total était correct, mais invisible/inexpliqué dans le détail) ; la réponse de fermeture
  n'était pas peuplée (`utilisateur`/`typePaiement` affichés en ObjectId brut au lieu du nom). Les
  deux corrigés par une réécriture de la construction de `theoriqueFermeture` sur l'union des types
  comptés/vendus et un `populate()` de la session avant la réponse.
- Vérifié en conditions réelles (API directe pour les scénarios FEFO/mixte/ordonnance/stupéfiant/
  stock insuffisant/annulation/fermeture multi-rôles — tous passés au premier essai) **et en
  navigateur de bout en bout** : ouverture de session, vente simple espèces (panier, paiement,
  validation), ticket affiché correctement avec le bon lot FEFO consommé (le plus proche de la
  péremption, y compris un lot limite accepté lors d'un test de réception antérieur), annulation par
  un Pharmacien adjoint via le `prompt()` natif (statut → Annulée, motif affiché, actions masquées
  ensuite), fermeture de session avec comptage saisi et écart affiché — les deux bugs ci-dessus
  trouvés et corrigés pendant cette passe, revérifiés après correction (rapprochement affichant
  désormais les deux lignes, nom d'opérateur correct immédiatement après fermeture).
- **Piège de clic natif réobservé** : un clic `computer` (coordonnées) sur certains liens/boutons
  (lien « Voir » d'une liste, bouton « Annuler la vente » juste après avoir stubé `window.prompt`)
  n'a parfois pas déclenché le gestionnaire Angular, sans erreur visible — contourné de façon fiable
  en sélectionnant l'élément par son texte et en appelant `.click()` directement via
  `javascript_tool`, comme déjà noté pour la saisie de formulaire ailleurs dans ce document.

### Améliorations UX transverses (critique client, deuxième passe)

Une deuxième critique côté client (après celle qui avait produit la flèche de retour et les deux
bugs du début de session) a listé 8 points ; 4 ont été traités dans la foulée, choisis par
l'utilisateur :

- **Retour de succès après enregistrement** (`services/core/feedback.service.ts`, nouveau) — un
  signal applicatif unique (`message: Signal<string | null>`), pas par écran : `succes(cleTraduction)`
  l'affiche 4 secondes puis l'efface tout seul. Affiché dans `layout/shell/shell.component.html`
  (au-dessus du `<router-outlet>`, donc visible après la navigation qui suit un save) plutôt que dans
  chaque composant de formulaire — un seul bandeau, pas un par écran. Posé sur les 5 formulaires
  d'enregistrement existants (`produit-form`, `fournisseur-form`, `compte-form`, `commande-form`,
  `inventaire-form`), chacun appelant `feedback.succes(...)` juste avant son `router.navigate(...)`
  existant — zéro changement de flux de navigation, juste un message en plus. **Vérifié en
  navigateur** : modifier "Doliprane Enfant" affiche bien "Produit modifié." en haut de l'écran liste,
  avec un bouton de fermeture.
- **Confirmation avant désactivation** — `produit-list`/`fournisseur-list`/`compte-list` font
  désormais `confirm(translate.instant('...CONFIRM_DESACTIVATION', { nom }))` avant d'appeler
  `disable()`, seulement si le compte/produit/fournisseur est actuellement actif (jamais de
  confirmation pour réactiver). **Vérifié en navigateur** : annuler la confirmation laisse le produit
  "Actif" (aucun appel réseau), l'accepter le désactive normalement.
- **Pagination — généralisée à toutes les listes du repo, pas seulement produits/fournisseurs,
  avec un vrai choix de taille de page.** D'abord posée sur `produit-list`/`fournisseur-list` seuls,
  puis étendue sur demande explicite ("pagination partout") à `compte-list`, `commande-list`,
  `lot-list`, `livraison-list`, `inventaire-list` — les 7 écrans de liste du repo qui chargeaient tout
  sans pagination en ont désormais une. Même méthode `listPagine(...)` ajoutée à chaque service
  (`CompteService`, `CommandeFournisseurService`, `LotService`, `LivraisonService`,
  `InventaireService`), toujours à côté de `list()` existant (inchangé, utilisé par les `<select>` de
  formulaire qui ont besoin du catalogue/de la liste entière) — jamais une seule méthode qui change de
  forme selon un paramètre. Backend : les 5 nouvelles routes acceptent `page`/`limite` optionnels via
  le même utilitaire `paginer()` (voir `molecule-plus-back/CLAUDE.md`), absents → comportement
  strictement inchangé.
  - **Composant partagé étendu avec un sélecteur de taille** (`shared/pagination/
    pagination.component.ts`) suite à une demande explicite de l'utilisateur ("il faut aussi le choix
    d'affichage"). Deux sous-parties désormais, dans un seul `<div class="pagination">` en
    `justify-content: space-between` : `.pagination__taille` (label + `<select>` 10/25/50/100, nouvel
    `@Input() limite`/`@Output() limiteChange`, toujours visible dès qu'il y a des données — y compris
    sur une seule page, pour permettre de réduire la taille de page soi-même) et `.pagination__nav`
    (Précédent/Page X sur Y/Suivant, masqué si `totalPages <= 1`, inchangé). Chaque écran garde
    maintenant `limite = signal(50)` (au lieu d'une constante figée) et `changerLimite(limite)` qui
    repart systématiquement en page 1 (changer la taille rend la page courante potentiellement hors
    limites) avant de relancer `charger()`.
  - **Vérifié en navigateur, pas seulement par API**, sur 4 écrans avec des données de test seedées
    pour de vrai forcer plusieurs pages (fournisseur et réception supplémentaires créés via API
    directe) : `produit-list` (2 éléments, limite forcée à 1 → navigation Suivant/Précédent, boutons
    désactivés aux deux bornes, `recherche` confirmée réinitialiser la page à 1), `lot-list` (11
    éléments, limite forcée à 3 → 4 pages, recherche testée depuis la page 4 et confirmée revenir en
    page 1), `commande-list` (6 éléments, limite forcée à 2 → 3 pages, filtre statut combiné à la
    pagination confirmé réinitialiser la page), `fournisseur-list` (2 éléments après seed). Puis
    **sélecteur de taille lui-même testé** sur `lot-list` (changement 50→10 confirmé par la requête
    réseau `GET /api/lots?page=2&limite=10` après clic Suivant, la taille choisie persiste bien à
    travers la navigation) et `produit-list` (changement 50→10, pagination restant masquée car 2≤10 —
    comportement correct, pas un bug). `compte-list`/`livraison-list`/`inventaire-list` vérifiés en
    navigation réelle (Suivant/Précédent) mais pas sur le sélecteur de taille lui-même — même
    composant partagé, déjà prouvé ailleurs. Toutes les limites de test temporaires ont été retirées du
    code avant ce commit (restaurées à `signal(50)` par défaut).
- **Filtre fournisseur sur l'écran Livraisons** — le backend (`GET /api/livraisons`) acceptait déjà
  `fournisseur`/`commandeFournisseur`, jamais exposé côté UI ; `livraison-list` a maintenant un
  `<select>` fournisseur (même liste que `FournisseurService.list()`, pas de pagination ici — nombre
  de fournisseurs toujours restreint). **Vérifié par API directe uniquement.**

**Reporté, pas oublié** (4 autres points de la même critique, non traités ce tour, à reprendre sur
demande explicite) : validation personnalisée des champs obligatoires (au-delà du `required` natif du
navigateur), recherche dans les `<select>` produit pour les gros catalogues, aide visuelle sur le
champ "numéro de lot" du comptage manuel d'inventaire (texte libre sans garde-fou, contrairement au
`<select>` de la correction d'import), confirmation avant les autres actions destructrices.

### Écran de vente — rebâti sur la piste « scan d'abord »

`docs/maquettes-vente.md` + `docs/maquettes/vente-3-pistes.html`/`vente-piste-b-etats.html` documentent
l'étape de design qui a eu lieu **avant** que `vente-comptoir` soit codé (§8 : l'écran de vente est
« le cœur du produit », donc maquetté plutôt que conçu directement en code comme les modules
précédents) — sur une branche restée à l'écart du reste du travail, importée après coup (voir le
commit `docs: integre les maquettes...`) puis **reprise dans `vente-comptoir.component.*`**, qui
n'utilisait jusque-là qu'une recherche classique façon `produit-list`. Couleurs recalées sur les
tokens actuels (`$gradient-sidebar` vert apothicaire pour la barre de scan, `$color-danger`/`$color-
success` sourds pour les lignes bloquées/payées) au lieu de la palette bleue d'origine des fichiers
HTML eux-mêmes — ces deux fichiers ne sont pas du code Angular, donc pas retouchés.

- **Repris tel quel** : champ de scan unique qui garde le focus (`#champScan`, refocus programmatique
  après chaque ajout/fermeture de panneau plutôt que l'attribut `autofocus` seul, peu fiable après un
  re-rendu Angular), ticket en lignes avec métadonnées sous le nom (rayon, badge ordonnance), panneau
  `F12` qui s'ouvre sur Espèces pré-sélectionné et le total déjà rempli, `F8` contextuel (met le
  ticket en cours de côté s'il y en a un, sinon ouvre la liste des tickets déjà en attente), `Échap`
  qui ferme un panneau ouvert ou vide le ticket (avec confirmation). Chaque raccourci reste aussi un
  vrai bouton cliquable (`<button>`, pas un `<div>` décoratif) : `F12` entre en conflit avec les outils
  de développement de Chrome selon le navigateur, le clic reste donc toujours une voie de repli, pas
  seulement le clavier.
- **Adapté, pas copié à l'identique — différences assumées avec la maquette d'origine** :
  - **`F9` lever un blocage ordonnance** devient, pour un opérateur déjà habilité
    (`ROLES_DISPENSATION`), le choix d'un motif dans la liste fermée de `core/structure/vente-caisse-
    motifs.ts` (reprise des 4 propositions de la maquette, **non validée par un pharmacien titulaire**,
    comme le document de maquettes le signalait déjà) — sans la double identification « pharmacien
    distinct de l'opérateur » de la maquette : le backend (`molecule-plus-back/app/routes/vente.js`)
    vérifie déjà le rôle du compte connecté, pas celui d'une deuxième personne qui s'authentifierait
    à la volée (fonctionnalité qui n'existe pas). Pour un opérateur **non habilité** (Caissier), la
    ligne reste bloquée sans aucune action possible — bug corrigé au passage : avant cette passe, un
    Caissier pouvait saisir n'importe quel motif en texte libre côté client puis se faire rejeter
    seulement par le `403` serveur au moment de valider, un aller-retour inutile et déroutant.
  - **`F8` mise en attente ne réserve aucun stock** — `services/vente-caisse/vente-attente.service.ts`
    garde les paniers en `sessionStorage` (par session de caisse), pas de nouvel état de mouvement de
    stock. C'est la question ouverte §17 entrée 20, non tranchée : tant qu'elle ne l'est pas, inventer
    une réservation côté front sans l'écrire au bon endroit (le journal de mouvements) aurait été pire
    qu'une absence de réservation honnête. Pas de compte à rebours d'expiration affiché non plus,
    puisque rien n'expire réellement — un panier attend jusqu'à ce qu'on le reprenne ou l'abandonne
    manuellement, et ne survit pas à la fermeture de l'onglet/du navigateur.
  - **`F2` (client) et `F4` (remise) sont visibles mais désactivés**, libellés « pas encore
    disponible » — aucun modèle `Client` ni champ de remise n'existe encore. Grisés en permanence et
    pas seulement selon le contexte (contrairement à la convention « grisé jamais masqué » qui
    s'applique au reste de la liste) : la distinction est documentée dans le composant pour ne pas la
    confondre avec un état contextuel plus tard.
  - **Pas de prévisualisation du lot FEFO sur le ticket avant validation** — la maquette affiche
    `LOT A2413 · exp. 08/2026` dès l'ajout d'une ligne ; en réalité le FEFO n'est décidé par le
    serveur qu'à la création de la vente (`POST /ventes`), le front n'a jamais cette information à
    l'avance (voir le commentaire déjà présent dans l'ancien composant). Le lot affecté reste visible
    après coup sur `vente-detail`, inchangé.
  - **Pas de « prochain numéro de ticket » affiché au repos** — non plus connaissable à l'avance côté
    front pour la même raison (`numero` est assigné par `prochainNumero('vente')` au moment de la
    création).
  - **Bug de navigation corrigé au passage** : accéder à `/vente-caisse/comptoir` par URL directe sans
    session ouverte affichait un comptoir sans aucune indication de session puis échouait
    silencieusement à la validation (`404` serveur peu clair pour l'opérateur). Le composant récupère
    maintenant la session courante dès l'ouverture et redirige vers `/vente-caisse` (l'écran
    d'ouverture) si aucune n'existe.
  - **L'écran de clôture (état 7 de la maquette, comptage par moyen de paiement + justification
    d'écart dans une liste fermée) n'a PAS été repris** — `session-detail.component` garde son
    rapprochement théorique/compté déjà existant (§ dédiée plus haut), sans le reskin visuel ni la
    liste fermée de motifs d'écart (§17 entrée 21, deuxième moitié, non traitée). Reporté, pas oublié.
- Vérifié par relecture du code et des deux templates (TS + HTML) après écriture — **build/navigateur
  non revérifiés dans cette passe** (une instance `ng serve` de l'utilisateur tournait déjà en
  parallèle au moment d'écrire ceci ; éviter de lancer une deuxième compilation concurrente). Un
  dernier `ng build` avant cette note a confirmé une compilation propre avec un unique avertissement
  de budget CSS (8,83 Ko contre 8 Ko, sous le seuil d'erreur de 10 Ko) — réduit en retirant une règle
  devenue redondante, à reconfirmer après le build suivant.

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
- **Retour à l'accueil, pour tous les rôles** : le logo (`sidebar__logo`, devenu un `<a routerLink
  ="/dashboard">`) et un item « Accueil » en tête de `sidebar__list` pointent tous les deux vers
  `/dashboard`. Volontairement **hors** de `accessibleDashboardModules(...)` — ce n'est pas un module
  de `MODULE_ACCESS`, juste le tableau de bord lui-même, déjà accessible à tout utilisateur authentifié
  (aucun `moduleAccessGuard` sur la route `dashboard` dans `app.routes.ts`). L'icône est une maison en
  SVG inline (même pattern que l'icône de déconnexion), pas une entrée de plus dans
  `shared/module-icon/` — elle ne décrit aucun module métier. Vérifié en navigateur (Claude-in-Chrome
  enfin connecté) avec un rôle `CAISSIER` : item « Accueil » bien présent malgré l'accès module le
  plus restreint, clic sur le logo depuis `/referentiel/produits` ramène à `/dashboard`.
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

### Identité visuelle — "Pharmacie de quartier"

**L'identité "bleu de minuit" reprise de Totalis a été remplacée** par une palette propre à
Molecule+, choisie par l'utilisateur parmi trois pistes maquettées dans un artifact (vert
apothicaire/"Pharmacie de quartier", safran-indigo/"Comptoir du marché", sombre ambré/"Console de
pilotage" — les deux dernières restent des alternatives documentées si le besoin de les reprendre se
présente). Tout passe par `src/assets/scss/_tokens.scss` — aucune couleur codée en dur ailleurs dans le
repo (vérifié par recherche globale avant ce changement), donc retheme = éditer ce seul fichier :

- **Couleurs** : `$color-primary` vert apothicaire (`#1F6F54`/`#154A38`), `$color-secondary` accent
  laiton (`#B08D3F`, utilisé pour la famille "technique" du tableau de bord), `$color-success/warning/
  danger/info` retenus sourds plutôt que des couleurs "signal" criardes, et une **échelle de gris à
  dominante sage** (`$color-gray-50..900`) plutôt qu'un gris neutre par défaut — un gris *choisi*, pas
  hérité. `$gradient-sidebar` passe d'un dégradé bleu nuit à trois tons à un dégradé vert à deux tons
  (`$gradient-primary` réutilisé tel quel, plus de teinte distincte pour la sidebar).
- **Typographie** : nouveau token `$font-display` (**Fraunces**, serif) réservé aux titres de haut
  niveau — `.page-header h1`, `.dashboard__welcome h1`, `.login-card__title`, `.sidebar__logo-title` —
  **jamais** au corps de texte ni aux titres de carte (`module-card h3` reste en `$font-primary`) :
  employé avec retenue, pas partout. `$font-primary` passe d'Inter à **Work Sans** (corps de texte).
  `$font-mono` passe de SF Mono à **IBM Plex Mono**, appliqué aux colonnes chiffrées déjà dédiées
  (`.data-table__col-qte/-prix/-total`) — pas à chaque nombre de l'app un par un, seulement là où une
  classe de colonne existait déjà pour ça. Polices chargées depuis Google Fonts dans `index.html`
  (remplace l'import Inter).
- **Pas touché** : rayons de bordure (`$radius-*`), ombres (sauf `$shadow-primary*` qui référence
  maintenant `$color-primary` dynamiquement au lieu d'un bleu codé en dur), espacements, transitions —
  la forme générale des composants reste celle déjà posée, seule la palette/typo change.
- **`_mixins.scss` inchangé** : tout est déjà exprimé via les tokens (`card-base`, `button-primary`,
  `input-base`...), donc aucune règle de mixin n'a eu besoin d'édition pour ce changement d'identité —
  seul un signe que le découplage tokens/mixins posé dès le départ a tenu sa promesse.
- Vérifié par `npm run build` (compilation SCSS propre) et recherche de couleurs codées en dur
  restantes (aucune trouvée hors `_tokens.scss`) ; **vérification visuelle en navigateur non faite** —
  Claude-in-Chrome déconnecté au moment de ce changement, à confirmer dès que possible (même réserve
  déjà notée pour le châssis sidebar/shell).

### Mon profil & Paramètres (nouveau)

Deux écrans distincts, pas un seul module : **`/profil`** (mot de passe, thème, langue — personnel,
accessible à tout rôle connecté, **hors `MODULE_ACCESS`** comme `/dashboard`) et **`/parametres/
{centre,fiscalite}`** (identité de l'officine + taux de TVA par défaut — transversal, gardé comme
`admin`, Titulaire/Admin). Demandé en bloc par l'utilisateur, avec une maquette proposée en artifact
avant le code (voir `docs/reuse-totalis.md` § dédiée pour la recherche Totalis qui a précédé — logo en
base64, re-vérification du mot de passe actuel) — même séquence que `vente-caisse`/piste « scan
d'abord », pas une exception.

- **Refonte technique nécessaire pour le sélecteur de thème** — c'était la vraie question avant de
  coder quoi que ce soit : `_tokens.scss` compilait chaque `$color-*` en hex figé, impossible à
  changer sans reconstruire. Résolu en 2 fichiers :
  - **`src/assets/scss/_theme-vars.scss`** (nouveau) — les 3 identités déjà maquettées
    (« Pharmacie de quartier » par défaut, « Comptoir du marché », « Console de pilotage » sombre) en
    propriétés CSS personnalisées, posées sur `:root`/`:root[data-theme='...']`. **`@use`-é uniquement
    depuis `styles.scss`** (le point d'entrée global listé dans `angular.json`), jamais depuis
    `_tokens.scss` ni un composant : Angular applique l'encapsulation de vue à chaque feuille de style
    de composant, ce qui réécrirait silencieusement `:root` en `:root[_ngcontent-xxx]` — un sélecteur
    qui ne cible plus jamais le vrai `<html>`. `_tokens.scss` continue d'être `@use`-é partout comme
    avant, mais ses `$variables` valent désormais `var(--color-primary)` etc. plutôt qu'un hex — un
    `var()` traverse le DOM sans être concerné par cette portée de composant, donc sûr à répéter.
  - Les couleurs sémantiques (success/warning/danger/info) restent **identiques dans les 3 thèmes**,
    déclarées une seule fois — un signal d'alerte ne doit jamais se confondre avec la couleur de
    marque, seuls l'accent et les neutres changent. `rgba($color-x, alpha)` ne fonctionnait plus une
    fois `$color-x` devenu un `var()` (la fonction Sass `rgba()` a besoin d'une vraie couleur) : les
    ~30 appels du repo sont passés à `rgba(var(--color-x-rgb), alpha)` (triplet RGB dédié, syntaxe CSS
    native, Sass la laisse passer telle quelle).
  - **`console-de-pilotage` (thème sombre) inverse volontairement `primary`/`primary-dark`** :
    `primary-dark` y est le ton le plus CLAIR, pas le plus sombre, parce que ce token porte le rôle
    « texte lisible sur un fond teinté » (`background: $color-primary-lighter; color:
    $color-primary-dark;`, répété sur plusieurs écrans) — sur fond sombre, c'est un ton clair qui
    reste lisible. Documenté dans `_theme-vars.scss` parce que ça ressemble à une erreur sinon. Un seul
    endroit n'a pas pu suivre cette astuce : `.sidebar__mark` (le badge « M+ », fond toujours blanc) a
    reçu son propre token dédié `--color-sidebar-mark-text` plutôt que de réutiliser `primary-dark`.
  - **`ThemeService`** (`services/core/theme.service.ts`) pose/retire `data-theme` sur `<html>` ;
    appliqué automatiquement par `AuthService` à chaque chargement de l'utilisateur (connexion, reprise
    de session, changement de préférence) via un point d'entrée unique (`definirUtilisateur()`) — aucun
    appelant n'a besoin d'y penser séparément. La langue (`ngx-translate`, déjà présent) suit le même
    chemin (`translate.use(user.langue)`).
- **Mot de passe en libre-service** (`routes/profil.js`, backend) — ré-authentifie sur l'ancien mot de
  passe via `bcrypt.compare` sur un document frais, jamais sur la confiance du seul token déjà
  présenté (repris de Totalis, voir `reuse-totalis.md`). Nom et identifiant restent strictement en
  lecture seule sur `/profil` — règle demandée explicitement, appliquée en n'exposant tout simplement
  aucun champ pour les modifier, pas par une validation qui les rejetterait.
- **`Parametre`** (`molecule-plus-back/app/models/parametre.js`) — **un singleton réel**, pas une
  collection filtrée par site comme le `Company` multi-tenant de Totalis : Molecule+ ne gère qu'une
  officine. Porte `pharmacieNom/Adresse/Telephone`, `logo` (même sous-document base64 que Totalis —
  aucune dépendance d'upload n'existe dans ce backend, inutile d'en ajouter une pour 200 Ko), et
  `tauxTVADefaut`.
- **« Imposer la TVA globalement » admettait 3 lectures possibles — décision prise, documentée, pas
  encore validée par un titulaire réel** : (a) un défaut qui ne fait que pré-remplir un *nouveau*
  produit ; (b) une valeur qui remplacerait le taux à la vente sans toucher la fiche produit ; (c) une
  réécriture en masse, volontaire, de tous les produits existants. **Les deux premières lectures
  auraient pu se confondre silencieusement avec un défaut anodin — retenu : (a) toujours (`POST
  /produits` complète `tauxTVA` depuis `Parametre.tauxTVADefaut` seulement si absent du corps de la
  requête, jamais sur un produit déjà créé) + (c) comme action séparée et explicite** (`POST
  /parametres/appliquer-tva`, bouton rouge dédié sur `/parametres/fiscalite`, confirmé via
  `shared/confirm` avant de partir — jamais déclenché par le simple fait d'enregistrer le taux). (b)
  écartée : réinterpréter le taux au moment de la vente aurait rendu le `tauxTVA` affiché sur la fiche
  produit mensonger.
- **`shared/confirm` déjà en place a été réutilisé immédiatement** pour l'action « Appliquer à tous les
  produits » (`danger: true`) — exactement le genre d'action qu'il a été construit pour couvrir.
- Nouvelle icône de module (`shared/module-icon`) — un glyphe « curseurs de réglage », volontairement
  différent du rouage déjà utilisé par `admin`, pour ne pas laisser deux entrées de sidebar se
  ressembler visuellement alors qu'elles couvrent des choses différentes.
- **Vérifié par `tsc --noEmit` et `ng build`** (compilation propre, seul l'avertissement de budget CSS
  déjà existant sur `vente-comptoir.component.scss` subsiste, sous le seuil d'erreur) — **aucune
  vérification visuelle en navigateur** : les 3 thèmes (notamment le contraste du thème sombre sur les
  quelques endroits « fond teinté + texte », au-delà du cas déjà corrigé de `.sidebar__mark`) restent à
  confirmer à l'œil avant de considérer ce thème sombre définitivement abouti.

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
- `docs/maquettes-vente.md` — **décisions de design de l'écran de vente** (lot 3), prises avant tout
  code : les 3 pistes proposées, pourquoi « scan d'abord » est retenue, les 7 états déroulés, et les
  questions métier que le maquettage a fait remonter. Les maquettes elles-mêmes sont dans
  `docs/maquettes/*.html`. À lire avant de coder le module `vente`.

Mets ces cinq docs à jour en même temps que le code, pas après coup. En particulier : toute règle de
gestion décidée (ou invalidée par un pharmacien) se note dans `metier-officine.md` avant d'être codée,
et toute décision de récupération/adaptation de code Totalis se note dans `reuse-totalis.md`.
