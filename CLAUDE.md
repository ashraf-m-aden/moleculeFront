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
npm test              # ng test (Karma/Jasmine) — en CI : --watch=false --browsers=ChromeHeadless
```

**`npm test` fait partie de la boucle de vérification, à nouveau.** Il ne l'était pas : la suite
front était le scaffold du CLI, jamais relu, et elle échouait — dont **un test depuis le tout
premier commit**. Il attendait « Hello, molecule-plus-front » dans un `<h1>` alors que
`app.component.html` n'a jamais contenu autre chose que `<router-outlet>` (`git log -S "Hello,"`
sur ce fichier ne renvoie rien). Les deux autres ont basculé le jour où `AppComponent` a commencé
à injecter `TranslateService`, sans que le `TestBed` ne reçoive de `TranslateStore`. Un spec cassé
depuis le premier commit n'a dérangé personne précisément parce que personne ne le lançait —
d'où la règle : si un test ne tourne pas dans la boucle, autant le supprimer que le garder rouge.

Nécessite l'API `molecule-plus-back` démarrée en parallèle (voir son propre CLAUDE.md) — sans elle,
le login échoue mais l'app compile et se sert normalement.

## Architecture

### État actuel (authentification, `referentiel`, `admin`, `approvisionnement`, `vente-caisse`, `parametres`, `alertes`, `ordonnances`)

transversal), `approvisionnement` (commandes fournisseur + réception avec lots/péremption/mouvements
de stock, lot 2), `vente-caisse` (session de caisse + vente au comptoir FEFO + annulation, lot 3 —
voir `docs/metier-officine.md` §16 et §4, § dédiée plus bas), `parametres` (identité de l'officine +
fiscalité globale, transversal comme `admin`, plus l'écran `/profil` personnel hors `MODULE_ACCESS`),
`alertes` (lot 4 — 13 des 15 types du §11, détection recalculée à chaque
consultation, pas de planificateur — voir § dédiée) et `ordonnances` (dispensation normale
seulement — §9.1/§9.2 ; stupéfiants de §9.3 explicitement hors scope, voir § dédiée).
L'écran de vente a été **maquetté avant d'être codé** (`docs/maquettes-vente.md`, piste « scan
d'abord » retenue) — seule exception à la règle générale de ce repo de concevoir directement en code,
parce que c'est le cœur du produit (§8) et qu'une disposition tranchée après coup aurait contredit le
modèle de données. Pas de NgRx store branché, pas de stupéfiants au-delà des garde-fous déjà posés —
ces fondations seront posées au fur et à mesure, pas par anticipation.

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
│   ├── parametres/                 # identité de l'officine + fiscalité + seuils d'alerte (voir § dédiée)
│   │   ├── centre, fiscalite, alertes
│   │   └── parametres.routes.ts
│   ├── alertes/alerte-list/alerte-list.component.ts  # lot 4 — écran unique (voir § dédiée)
│   ├── ordonnances/                  # dispensation normale seulement (voir § dédiée)
│   │   ├── ordonnance-list, ordonnance-form, ordonnance-detail
│   │   └── ordonnances.routes.ts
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
│   │   ├── vente-caisse-motifs.ts                # liste fermée des motifs de levée d'un blocage ordonnance (F9, comptoir)
│   │   └── stock-lots-roles.ts                     # ROLES_DECLARATION_RAPPEL (Titulaire seul) — rappel sanitaire d'un lot
│   └── types/
│       ├── User.ts                            # UserLoad (+ theme/langue) + UserCreateInput/UserUpdateInput (module admin)
│       ├── Produit.ts, Fournisseur.ts
│       ├── CommandeFournisseur.ts, Lot.ts, MouvementStock.ts, Reception.ts
│       ├── TypePaiement.ts, SessionCaisse.ts, Vente.ts
│       ├── Parametre.ts                       # Logo + Parametre/ParametreInput (identité officine, TVA par défaut)
│       ├── Import.ts                          # RapportImport — reflet du rapport POST /<module>/import
│       ├── Alerte.ts                          # §11, 13 des 15 types — voir § dédiée
│       └── Ordonnance.ts                      # §9.1/§9.2, dispensation normale seulement — voir § dédiée
├── services/
│   ├── core/auth.service.ts, feedback.service.ts, theme.service.ts, profil.service.ts
│   │   # feedback.service.ts : bandeau de succès, voir § UX transverses ; theme.service.ts : pose/retire
│   │   # [data-theme] sur <html> ; profil.service.ts : mot de passe + préférences en libre-service
│   ├── referentiel/produit.service.ts, fournisseur.service.ts  # CRUD + importer(csv)
│   ├── admin/compte.service.ts
│   ├── approvisionnement/commande-fournisseur.service.ts        # CRUD + envoyer/annuler/clore/receptionner
│   ├── stock-lots/lot.service.ts, mouvement-stock.service.ts, livraison.service.ts, inventaire.service.ts  # lecture seule (inventaire : + création)
│   ├── vente-caisse/type-paiement.service.ts, session-caisse.service.ts, vente.service.ts, vente-attente.service.ts
│   ├── parametres/parametre.service.ts         # get/update + appliquerTauxTVA() (action séparée, voir § dédiée)
│   ├── alertes/alerte.service.ts                 # listPagine (redéclenche la détection), compte/vue/traiter/ignorer
│   └── ordonnances/ordonnance.service.ts          # creer/listPagine/get + delivrer/renouveler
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
  `vente-detail.component.ts` gardait en revanche `prompt()` pour le motif d'annulation d'une vente —
  ce service ne couvrait que oui/non, pas une saisie de texte ; voir `shared/prompt/` plus bas, qui
  couvre maintenant ce cas et a fait disparaître ce dernier `prompt()` natif du repo.
- **Vérifié par relecture + `tsc --noEmit`** (compilation propre) — vérification visuelle en
  navigateur non faite dans cette passe (une instance `ng serve` de l'utilisateur tournait déjà en
  parallèle, pour ne pas lancer de deuxième compilation concurrente).

### Saisie de texte avant action destructive — `shared/prompt/`

Demandé explicitement par l'utilisateur : l'annulation d'une vente (`vente-detail.component.ts`) restait
le seul endroit du repo à utiliser `prompt()` natif (motif d'annulation, obligatoire) — `shared/confirm`
ne couvre que oui/non, pas une saisie de texte libre, donc insuffisant pour ce cas. Même mécanique que
`shared/confirm`/`shared/aide` : `MatDialog` réutilisé pour son overlay/fond assombri/piège de focus/
échap-pour-fermer, jamais pour son thème — `.btn-primary`/`.btn-secondary` déjà existants, pas de classe
`mat-*` dans le rendu.

- `shared/prompt/prompt-dialog.component.ts` — le contenu du dialogue (`PromptDialogData` : `message`
  obligatoire, `titre`/`placeholder`/`valeurInitiale`/`confirmerLabel`/`annulerLabel` optionnels,
  `requis` par défaut `true` qui grise « Confirmer » tant que le champ est vide). Un seul `<input
  type="text">` (pas de `<textarea>` : un motif d'annulation est une ligne, pas un pavé, et Entrée
  valide directement comme le ferait `prompt()` natif). Ferme avec la valeur recadrée (`trim()`) ou
  `undefined` (annuler/Échap/fond assombri) — jamais une chaîne vide.
- `shared/prompt/prompt.service.ts` — `PromptService.demander(data): Observable<string | null>`,
  normalise `undefined` en `null` (jamais `string | undefined`), même convention que `ConfirmService`
  retournant toujours un booléen propre.
- Posé sur l'unique `prompt()` du repo (motif d'annulation de vente) — tout nouveau besoin de saisie
  de texte avant une action doit passer par ce service, plus jamais par `prompt()` natif. Recherche
  globale confirmant qu'aucun autre appel `prompt()` ne subsiste dans `src/`.
- Vérifié par `ng build` (compilation propre) — **vérification visuelle en navigateur non faite**
  (Claude-in-Chrome déconnecté), à confirmer dès que possible : en particulier que Entrée dans le champ
  valide bien le dialogue et que le focus se pose automatiquement dans l'input à l'ouverture.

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

**Refonte de `produit-form` — maquettée en artifact avant d'être codée**, même séquence que
`lot-detail`/`vente-caisse`/`profil`. L'ancien formulaire empilait 6 `<fieldset>` (24 champs) dans une
seule carte à défiler — modifier le prix de vente obligeait à faire défiler Identification/Classement/
Réglementaire d'abord. Remplacé par :

- **Rail de navigation à gauche** (6 sections, icône + libellé) qui affiche une seule section à la
  fois — tous les champs restent dans le même `<form>`/`#form="ngForm"` (juste masqués via `[hidden]`,
  jamais retirés du DOM avec `@if`), donc `form.invalid` continue de porter sur l'ensemble des champs
  requis (`nom`/`codeInterne`/`facteurConversion`, tous dans la section Identification) exactement
  comme avant — changer de section ne perd ni ne contourne aucune validation.
- **Bandeau d'identité enrichi** (nom en `$font-display`, sous-titre mono code interne · dosage · forme
  galénique, chips réglementaires) **seulement en modification** — en création, le titre reste le
  simple `TITLE_NEW` d'avant : rien à résumer tant que le produit n'existe pas. Chips réutilisant les
  classes `.badge` déjà existantes (pas un système parallèle) : rayon et liste réglementaire toujours
  affichés (identité), ordonnance obligatoire/chaîne du froid/indispensable seulement si vrais (sinon
  silence plutôt qu'un chip « non applicable » bruyant) — `liste_I`/`liste_II` en `badge--warning`,
  `stupefiant` en `badge--danger`, cohérent avec la sévérité déjà utilisée pour les statuts de lot.
- **Case à cocher avec sa consigne réelle en une ligne** (`ordonnanceObligatoire` → « Bloque la vente
  au comptoir sans motif tracé », `chaineDuFroid` → « Ajoute un contrôle obligatoire à la réception »)
  plutôt qu'un libellé seul — ces deux cases ont un effet concret ailleurs dans l'app (vente-comptoir,
  réception) qu'un intitulé seul ne rend pas évident.
- **Repère de calcul en section Économie** (`prixAchatHT × coefficient = suggéré`, affiché seulement si
  les deux sont renseignés) — purement informatif, ne réécrit jamais `prixVenteTTC` saisi, même esprit
  que l'avertissement de marge négative déjà existant côté réception.
- Vérifié par `ng build` (compilation propre) — **vérification visuelle non faite** (Claude-in-Chrome
  déconnecté), à confirmer dès que possible, notamment le comportement du rail en-dessous de 992px
  (bascule en rangée horizontale scrollable plutôt qu'empilé verticalement, pas encore testé au doigt).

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

**Refonte de `commande-detail` — maquettée en artifact avant d'être codée**, même séquence que
`lot-detail`/`produit-form`/`session-detail`. L'ancien écran n'avait qu'un badge de statut + un
tableau plat (produit/commandée/reçue/reliquat/prix) — il fallait connaître les 6 statuts par cœur
pour savoir où en est une commande dans son cycle de vie :

- **Stepper de progression** (Brouillon → Envoyée → Réception → Soldée) remplace le badge seul.
  « Réception » couvre volontairement `partiellement_livree` ET `livree` au même index : passer à
  « Soldée » reste un geste manuel séparé (`peutClore()`/`clore()`), la commande ne saute pas
  d'étape juste parce que tout est arrivé. Le total reçu/commandé (toutes lignes confondues) s'affiche
  sur l'étape courante.
- **`annulee` sort du stepper** — bandeau rouge à part plutôt qu'une étape barrée dans la séquence :
  une annulation n'est pas une étape de progression, c'est un abandon. Le sous-texte affirme qu'aucun
  lot n'était encore reçu (vrai par construction : `commande-fournisseur.js` refuse déjà l'annulation
  dès qu'un lot est arrivé, donc ce cas ne peut pas se produire — pas une supposition optimiste).
- **Chaque ligne devient une carte avec une barre de progression de réception** (reçu/commandée +
  reliquat) à la place d'une ligne de tableau plate, plus le chip "Chaîne du froid" déjà vu sur
  `lot-detail`/`produit-form` quand `ligne.produit.chaineDuFroid` est vrai.
- **`dateLivraisonAttendue` affichée pour la première fois** — chargée par l'API depuis le début
  (`CommandeFournisseur.dateLivraisonAttendue`) mais jamais montrée à l'écran ; remarqué en relisant
  le composant pour cette refonte, pas un changement de contrat.
- **5 clés i18n devenues mortes retirées** (`COL_PRODUIT`/`COL_QUANTITE_COMMANDEE`/
  `COL_QUANTITE_RECUE`/`COL_RELIQUAT`/`COL_PRIX` sous `COMMANDES.DETAIL`) — n'avaient plus aucun
  appelant une fois le tableau remplacé par les cartes, vérifié par recherche globale avant
  suppression.
- Vérifié par `ng build` (compilation propre) et par appel API direct contre les commandes réelles en
  base : les 4 statuts non-brouillon/non-annulée présents (`envoyee`, `partiellement_livree`,
  `livree`, `soldee`) retombent chacun sur l'étape de stepper attendue — **vérification visuelle en
  navigateur non faite** (Claude-in-Chrome déconnecté), à confirmer dès que possible, notamment le
  rendu du stepper sur un statut `brouillon` ou `annulee` (aucune commande dans ces deux statuts
  n'existe actuellement en base de dev pour une vérification en conditions réelles).

**Refonte de `reception` — maquettée en artifact avant d'être codée**, même séquence que
`commande-detail`/`lot-detail`/`produit-form`. Première refonte de ce repo déclenchée par une
**revue de l'écran dans le navigateur**, pas par une relecture de code : trois défauts mesurés au
DOM, pas supposés.

- **Deux correctifs transverses d'abord, indépendants de la refonte** : `.form-section`
  (`_shared-ui.scss`) reçoit `min-width: 0`. Un `<fieldset>` garde `min-inline-size: min-content`
  de la feuille de style du navigateur et refuse donc de rétrécir sous la largeur naturelle de son
  contenu — l'`overflow-x: auto` d'un `.data-table-wrap` qu'il contient ne servait à rien, et le
  tableau débordait de sa carte au lieu de défiler dedans (mesuré ici : wrap à 1509px dans une carte
  de 1100px, soit 442px de tableau sur le fond de page, bouton « Retirer » compris). **Le même
  pattern `fieldset` + tableau existe sur `commande-form`, `ordonnance-form` et `inventaire-form`**,
  qui avaient donc le même défaut latent — la correction est globale, pas locale à cet écran. Et les
  deux cartes de `reception` (import en `.form-card` à 760px, saisie en `.form-card--wide` à 1100px)
  sont passées au même gabarit : deux blancs empilés désalignés à droite.
- **Changement de métaphore : un lot n'est pas une ligne de tableau, c'est un bloc de saisie.**
  L'ancien tableau à 8 colonnes consacrait 440px d'en-tête (« État du colis conforme (pas de casse,
  emballage intact) ») à une seule case à cocher, pendant que l'avertissement de péremption courte
  **et sa case d'acceptation** étaient compressés *dans la cellule Date*, sur huit lignes dans une
  colonne de 150px, faisant passer la hauteur de ligne de 40 à 230px. La décision la plus engageante
  de l'écran occupait la plus petite case. Désormais : une carte par produit, un bloc par lot (grille
  de 5 champs), contrôles de conformité en cases étiquetées sous la grille, et la péremption courte
  en **bandeau pleine largeur** reprenant l'anatomie de `.lot-rappel` de `lot-detail` (icône ronde +
  texte) — même nature d'information, donc même traitement.
- **`reception.component.scss` est la première feuille de style de cet écran** : l'écran le plus
  complexe du module était jusqu'ici assemblé uniquement avec les classes génériques de liste
  (`.data-table`, `.form-card`), conçues pour afficher des données en lecture. C'était la cause
  racine des deux défauts ci-dessus, pas un détail d'habillage.
- **Bandeau de contexte** (fournisseur, date de commande, livraison attendue, statut, retard
  calculé) — les quatre venaient déjà de `commande()`, chargée depuis le premier jour, et
  n'étaient affichés nulle part : on réceptionnait sans savoir de quelle livraison il s'agissait.
  Pas de numéro de commande affiché : `CommandeFournisseur` n'en porte aucun (vérifié dans le
  modèle avant de l'inventer dans la maquette).
- **Prix d'achat pré-rempli au `prixAchatConvenu`**, avec l'écart en % affiché sous le champ quand
  le fournisseur a changé de tarif. Il valait `0` : à la fois faux et accepté par `required`, et
  `recalculerPmp()` (backend) encaissait ce 0 dans le PMP du produit. Même repli appliqué à l'import
  Excel (`validerImport()`), qui retombait lui aussi sur 0.
- **Compteurs vivants** : le reliquat se décrémente à la saisie, la barre se remplit, et un
  dépassement bascule compteur/barre/bordure de carte/champ quantité en rouge. « Reste à recevoir »
  était un texte figé — et **rien, ni côté client ni côté serveur, n'empêche de réceptionner 500 sur
  une commande de 50** (`commande-fournisseur.js` fait `quantiteRecue += quantite` sans borne). Le
  garde-fou posé ici ne fait que **signaler** : refuser réellement demande une décision métier
  (trop-perçu accepté et tracé, ou rejeté ?) non tranchée — à poser dans `metier-officine.md` §17
  avant de coder un refus.
- **`peutValider()`** remplace le seul `form.invalid` : un formulaire sans aucun contrôle n'est
  jamais `invalid`, donc « Valider la réception » était cliquable sur un écran vide pour ne renvoyer
  qu'un message d'erreur. Bloque aussi tant qu'un lot à péremption courte n'est ni confirmé ni
  retiré — le soumettre tel quel le ferait refuser par le serveur et obligerait à le réceptionner
  une seconde fois à part.
- **L'import redevient un raccourci** : un bouton dans le bandeau de contexte qui déplie son
  panneau, au lieu d'une carte pleine largeur en tête d'écran. Le panneau est **forcé ouvert tant
  que `lignesImportees()` n'est pas vide** — le replier ferait disparaître du travail de correction
  en cours.
- **Contrat HTTP strictement inchangé** : `submit()` et `POST /commandes-fournisseur/:id/reception`
  ne bougent pas, champs de conformité compris. Aucune route, aucune migration, aucun champ de
  projection ajouté — les chips se limitent donc à ce que le populate du détail expose déjà (rayon,
  `chaineDuFroid`) ; `indispensable`/`listeReglementaire` demanderaient d'étendre la projection,
  pas fait pour cette passe.
- **Vérifié en navigateur, pas seulement par `ng build`**, sur la commande réelle en base
  (fournisseur « VA Grossiste du Port », reliquat 50) : bandeau de contexte avec « En retard de
  3 jour(s) » calculé correctement, prix pré-rempli à 90 avec son « convenu : 90 », compteur passant
  à 0 vert puis à `+1` rouge au dépassement, bandeau de péremption courte déclenché à J-60 avec sa
  case, et **la bascule complète vérifiée** : case cochée → bouton de validation réactivé, message
  de blocage disparu, bordures rouges retirées. **Thème sombre « Console de pilotage » vérifié aussi**
  (tout passe par les tokens, accent laiton sur le liseré de lot et le bouton de validation, bandeau
  rouge toujours lisible). Deux défauts d'alignement trouvés et corrigés à l'œil pendant cette
  passe : l'`auto-fit` de la grille faisait retomber « Emplacement » seul sur une deuxième ligne
  (remplacé par des colonnes explicites), et un libellé sur deux lignes décalait les champs voisins
  (hauteur de deux lignes réservée d'office sur `.champ label` — vaut aussi pour une traduction plus
  longue, qu'aucune largeur de colonne ne peut anticiper).
- **Piège de dev réobservé** : ajouter un `styleUrl` à un composant qui n'en avait pas fait échouer
  `ng serve` déjà démarré sur `TS-992008: Could not find stylesheet file` alors que `ng build` passe
  et que le fichier existe. Un `touch` sur le `.scss` et le `.ts` a suffi à le resynchroniser — même
  famille que le redémarrage nécessaire après l'ajout d'un arbre de routes lazy (voir § approvisionnement).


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

**Refonte de `lot-detail` — maquettée en artifact avant d'être codée** (même séquence que `vente-caisse`/
`profil`/`parametres`, voir ces sections). L'ancien écran traitait un lot comme une fiche générique
(grille label/valeur + tableau plat des mouvements) ; `metier-officine.md` §14 attend plutôt une vraie
fiche de traçabilité (« qu'est-ce qu'il me reste, par quels mouvements ce lot est-il passé ») — la
refonte répond directement à ça :

- **Bandeau de péremption** en tête d'écran (3 états — `ok`/`warning`/`danger`, mêmes seuils J-90/J-30
  que `lot-list`, désormais centralisés dans `core/structure/peremption.ts` plutôt que dupliqués dans
  les deux écrans), remplace la ligne « Péremption » noyée dans la grille d'identité.
- **Colonne d'identité compacte** (quantité, prix d'achat réel, fournisseur, date de réception) à la
  place de la grille `form-card` à 5 champs.
- **Historique des mouvements en timeline verticale**, pas un tableau : une pastille par mouvement
  (icône entrée/sortie/ajustement — `categorieMouvement()` suit le signe de la quantité, sauf
  `ajustement_inventaire` toujours catégorisé « ajustement » quel que soit son signe), quantité signée
  colorée, et le document d'origine en lien inline plutôt qu'en colonne.
- **Bug corrigé au passage** : le lien vers le document d'origine (`lienDocument()`) ne résolvait que
  `CommandeFournisseur` — une vente (`documentType: 'Vente'`, posé par `vente.js` depuis le début)
  n'affichait jamais de lien. Étendu aux deux types (`/vente-caisse/ventes/:id` en plus de
  `/approvisionnement/commandes/:id`).
- **Pagination ajoutée au journal des mouvements** (demande explicite de l'utilisateur) — jusqu'ici
  `GET /mouvements-stock` renvoyait tout le journal d'un lot sans limite. `utils/pagination.js` (déjà
  utilisé par lots/livraisons/inventaires/commandes/comptes) appliqué ici aussi, **plus un changement
  de tri** (`createdAt: -1`, plus récent en premier — la timeline se lit comme un fil d'activité, pas
  un historique ascendant) : seul consommateur de cette route, donc sûr à changer sans casser un autre
  écran. `MouvementStockService.list()` (non paginé) remplacé par `listPagine()` plutôt que gardé à
  côté — rien d'autre ne l'utilisait, le garder aurait laissé du code mort.
- Vérifié par `ng build` (compilation propre) et relecture ligne à ligne du template — **vérification
  visuelle en navigateur non faite** (Claude-in-Chrome déconnecté au moment de cette implémentation),
  à confirmer dès que possible.

**Refonte de `livraison-detail`, `inventaire-detail` et `vente-detail`** — maquettées ensemble en un
seul artifact (3 onglets) avant d'être codées, même séquence que les refontes précédentes. Les trois
partageaient le même symptôme : des tableaux plats pour des données qui se comparent naturellement
(compté/système, reçu/attendu) ou qui décrivent un document déjà figé (reçu de livraison, ticket de
caisse) — remplacés par des cartes, cohérent avec `lot-detail`/`commande-detail`.

- **`livraison-detail`** : chaque lot reçu devient une carte (produit, n° de lot, emplacement en chip)
  avec péremption/quantité/prix en colonnes à droite — le badge de proximité de péremption réutilise
  `classeBadgePeremption()` de `core/structure/peremption.ts`, mêmes seuils J-90/J-30 que `lot-list`/
  `lot-detail`, pas une nouvelle logique.
- **`inventaire-detail`** : un bandeau de résumé en tête (« Aucun écart sur N ligne(s) » vert, ou « N
  écart(s) sur M » orange) — nouveau, n'existait pas avant (il fallait parcourir tout le tableau pour
  savoir si un comptage était propre). Chaque ligne compare compté→système côte à côte au lieu de deux
  colonnes séparées. **Cas limite couvert explicitement par `nombreEcarts()`** : une ligne non
  rapprochée (`lot: null`) a `quantiteSysteme: 0` côté serveur (`inventaire.js`, lot non trouvé), donc
  `ecart = quantiteComptee - 0` — non nul dans la quasi-totalité des cas réels, sauf le cas limite
  d'un comptage à 0 sur un numéro de lot inconnu (ecart = 0 malgré un lot jamais rapproché, qui reste
  pourtant « à vérifier en priorité » d'après `metier-officine.md` §6.4). `nombreEcarts()`/
  `estNonRapprochee()` comptent ce cas comme un écart indépendamment de sa valeur numérique, pour que
  le bandeau n'affiche jamais "Aucun écart" sur un comptage contenant une ligne non reconnue par le
  système.
- **`vente-detail`** : reskinné en ticket de caisse — **repris une deuxième fois ensuite** (voir
  § dédiée plus bas, « Reçu de caisse, dialogue d'encaissement, recherche cliquable », la première
  passe lisait encore trop comme une carte boutique). `window.print()` déjà existant, une règle
  `@media print` ajoutée pour que l'impression n'inclue ni la flèche de retour ni les boutons d'action,
  seulement le ticket. **La répartition FEFO par lot est enfin affichée** (`ligne.lots[]`, avec lien
  vers chaque lot) — cette donnée existe depuis le début (`Vente.lignes[].lots`) mais n'apparaissait
  jamais nulle part à l'écran, remarqué en relisant le composant pour cette refonte, pas un changement
  de contrat.
- **Clés i18n mortes retirées** sur les trois écrans (`LIVRAISONS.DETAIL.TITLE`/`SECTION_IDENTITE`,
  `VENTES.DETAIL.SECTION_IDENTITE`/`SECTION_LIGNES`) — plus aucun appelant une fois les anciens
  `<fieldset>`/tableaux remplacés par les cartes, vérifié par recherche globale avant suppression.
- Vérifié par `ng build` (compilation propre) et en rejouant à la main, par appel API direct, chaque
  règle d'affichage contre les trois documents réels utilisés pour construire la maquette : seuil de
  péremption du lot de livraison (386 jours restants → aucun badge, correct), compte d'écarts de
  l'inventaire (0 sur 1 ligne → bandeau vert, correct), répartition FEFO et rendu de paiement de la
  vente (2 lots, rendu calculé à 0 sur un paiement espèces reçu=montant). **Vérification visuelle en
  navigateur non faite** (Claude-in-Chrome déconnecté), à confirmer dès que possible — en particulier
  le rendu `@media print` du ticket, qui ne peut pas être vérifié autrement qu'à l'œil.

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
- **`vente-list`/`vente-detail`** : historique paginé + vue détail (produits, paiements, rendu,
  `window.print()`). `peutAnnuler()` = vente `finalisee` ET rôle dans `ROLES_ANNULATION_VENTE` ;
  `annuler()` utilisait `prompt()` natif (motif obligatoire) — remplacé depuis par `shared/prompt/`,
  voir § dédiée plus bas, dernier `prompt()` natif du repo à disparaître.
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
  - **L'écran de clôture (état 7 de la maquette)** — le reskin visuel a été fait dans une passe
    séparée (voir § dédiée « Refonte de `session-detail` » plus bas), **mais pas la justification
    d'écart par liste fermée** : §17 entrée 21 (deuxième moitié) reste non tranchée par un
    pharmacien, donc toujours absente. Reporté, pas oublié.
- Vérifié par relecture du code et des deux templates (TS + HTML) après écriture — **build/navigateur
  non revérifiés dans cette passe** (une instance `ng serve` de l'utilisateur tournait déjà en
  parallèle au moment d'écrire ceci ; éviter de lancer une deuxième compilation concurrente). Un
  dernier `ng build` avant cette note a confirmé une compilation propre avec un unique avertissement
  de budget CSS (8,83 Ko contre 8 Ko, sous le seuil d'erreur de 10 Ko) — réduit en retirant une règle
  devenue redondante, à reconfirmer après le build suivant.

### Refonte de `session-detail` — comptage de fermeture groupé

Maquettée en artifact avant d'être codée (même séquence que `lot-detail`/`produit-form`), à la
demande explicite de l'utilisateur. Le vrai problème de l'ancien écran : `GET /types-paiement`
renvoie **18 moyens de paiement** (espèces + 17 réels de Djibouti, `seed-types-paiement.js`), tous
affichés en une colonne de table à chaque fermeture — long à parcourir pour trouver celui qu'on veut
compter, alors qu'une session donnée n'en utilise typiquement que 1 à 3.

- **N'affiche, pour le comptage, que les espèces (toujours) et les moyens réellement utilisés dans
  une vente finalisée de cette session** — demande explicite de l'utilisateur. « Toujours » pour les
  espèces : un tiroir reste physiquement rempli du fond de caisse même sans aucune vente en espèces
  pendant la session, il faut pouvoir le compter quand même. Calculé côté front
  (`chargerComptageInitial()`, `SessionDetailComponent`) en sommant `GET /ventes?sessionCaisse=...`
  par type de paiement — **aucune nouvelle route backend** : c'est le même calcul que
  `theoriqueFermeture` que le serveur refera de toute façon à la fermeture, ceci ne sert qu'à décider
  quoi afficher avant de soumettre.
- **Les 17 moyens non espèces regroupés visuellement** (Cartes bancaires / Mobile money & portefeuilles
  / Transferts internationaux), par code dans `core/structure/type-paiement-groupes.ts` — purement
  côté front, `TypePaiement` ne porte aucun champ catégorie. Un moyen futur non reconnu retombe dans
  un groupe "Autres", jamais masqué silencieusement.
- **Écart calculé ligne par ligne dans le rapprochement** (session fermée), pas seulement le total
  global comme avant — repère plus vite quel moyen précis a un problème plutôt que de devoir
  recompter les lignes une par une pour le trouver.
- **Pas ajouté** : une liste fermée de motifs d'écart (état 7 de la maquette-vente) — §17 entrée 21
  n'a toujours pas été tranchée par un pharmacien, l'inventer ici aurait dépassé le périmètre d'une
  refonte visuelle. Voir la note dans § « Écran de vente » plus haut.
- Vérifié en conditions réelles (pas seulement `ng build`) : reproduit à la main en PowerShell la
  logique exacte de `chargerComptageInitial()` contre la session réellement ouverte au moment de la
  refonte (`GET /ventes?sessionCaisse=...`, 0 vente enregistrée) — confirme que seules les « Espèces »
  s'affichent, les 17 autres moyens masqués comme prévu. Rejoué aussi le calcul d'écart par ligne
  contre une session déjà fermée en base (Espèces théorique=1000/compté=1000/écart=0, BCIMR Connect
  théorique=0/compté=300/écart=+300, somme = écart total déjà stocké) — correspond exactement.
  **Rendu visuel non confirmé en navigateur** (Claude-in-Chrome déconnecté), à faire dès que possible.

### Impression — correctif global (`styles.scss`)

Revue de toutes les fonctions d'impression du repo (une seule à ce jour : `window.print()` sur
`vente-detail`) sur demande explicite de l'utilisateur. Le `@media print` posé dans
`vente-detail.component.scss` ne peut cacher que ce que CE composant rend lui-même
(`.page-header`/`.ticket__actions`) — l'encapsulation de vue Angular (`ViewEncapsulation.Emulated` par
défaut) l'empêche structurellement d'atteindre la sidebar/topbar du châssis, qui vivent dans
`ShellComponent`/`SidebarComponent`, deux composants différents. Sans correctif, imprimer un ticket
imprimait aussi la sidebar verte pleine hauteur à côté, et le châssis (pensé pour une fenêtre,
`height:100dvh` + défilement interne) coupait tout contenu plus haut que l'écran au moment de
l'impression (le papier n'a pas de défilement, seulement des pages).

- **Règle ajoutée dans `src/styles.scss`** (le seul fichier jamais scoping-é par Angular, même
  raison que `_theme-vars.scss` plus haut) : `app-sidebar`/`.shell__toolbar`/`.shell__bandeau-succes`/
  `.shell__backdrop` passent en `display:none` à l'impression, et `html`/`body`/`app-root`/
  `app-shell`/`.shell`/`.shell__main`/`.shell__content` repassent en `height:auto`/`overflow:visible`.
- Vérifié en récupérant le CSS compilé depuis le serveur de dev (`http://localhost:4300/styles.css`)
  et en confirmant que la règle apparaît bien non scoping-ée (aucun attribut `_ngcontent-*` sur les
  sélecteurs) — pas une vérification visuelle à l'œil, mais la bonne façon de vérifier qu'une règle
  CSS globale a été correctement injectée là où l'encapsulation ne peut pas l'atteindre.

### Reçu de caisse, dialogue d'encaissement, recherche cliquable

Trois demandes groupées après la refonte précédente (§ ci-dessus) : le ticket de `vente-detail`
« ne ressemble pas du tout à un vrai ticket de caisse » (confirmé par l'utilisateur via question à
choix multiples : à la fois un problème de style — trop élégant, carte boutique en `$font-display` —
et un problème d'affichage concret), le dialogue d'encaissement de `vente-comptoir` méritait un
meilleur design, et chercher un produit au comptoir devait permettre de l'ajouter d'un clic sur sa
ligne plutôt que sur un bouton séparé.

- **`vente-detail` repris en véritable reçu thermique** : tout en `$font-mono` (plus de
  `$font-display` — règle « jamais sur un titre de carte » de `_tokens.scss`, ignorée par la première
  passe), fond `$color-bg-secondary` (teinte « papier » pâle, et accessoirement theme-safe — contraste
  avec `card-base`/`$color-white` utilisé ailleurs pour les cartes, qui reste un blanc fixe dans les 3
  thèmes et donc un risque de contraste non vérifié en thème sombre, voir § Identité visuelle),
  largeur resserrée à 380px, séparateurs en pointillés épais façon découpe de bande de caisse, et un
  **pointillé de remplissage** entre le nom du produit/moyen de paiement et son montant
  (`.ticket-ligne__leader`/`.ticket-paiement__leader`) — l'alignement visuel classique d'un ticket
  réel, absent de la première version. **En-tête d'enseigne ajouté** : `ParametreService.get()` (déjà
  accessible à tout rôle authentifié, `GET /parametres` n'est gardé que par `auth`, pas
  `requireModuleAccess`) affiche `pharmacieNom`/`Adresse`/`Telephone` en tête du reçu, non bloquant
  (erreur silencieuse — un ticket reste consultable sans ce bloc).
  - **Vrai bug corrigé au passage, pas seulement un reskin** : `.ticket-ligne__principale` était en
    `display:flex` sans `min-width:0` sur le conteneur du nom — un nom de produit long (fréquent en
    pharma, ex. une dénomination commune internationale complète) pouvait pousser `.ticket-ligne__total`
    hors de la bande de 460px au lieu de passer à la ligne, un défaut invisible sans un vrai nom long en
    base pour le révéler. Corrigé par `min-width:0`/`overflow-wrap:anywhere` sur le nom et
    `flex-shrink:0` sur le total — plus robuste aussi dans la nouvelle largeur resserrée à 380px.
  - Boutons d'action passés de classes locales ad hoc (`.btn`/`.btn--secondary`/`.btn--danger-text`)
    aux classes globales déjà établies partout ailleurs dans le repo (`.btn-secondary`/`.btn-danger`,
    `_shared-ui.scss`) — la première passe avait réinventé un système de boutons local sans s'en
    rendre compte, repéré en comparant à la convention documentée § UX transverses.
- **Dialogue d'encaissement (`vente-comptoir`, panneau `comptoir-panel--pay`)** : chaque ligne de
  paiement devient une carte (`comptoir-paycard`, teintée en vert pâle quand c'est une ligne espèces)
  avec un libellé au-dessus de chaque champ (montant / montant reçu) plutôt que des champs nus alignés
  en une seule rangée serrée. En-tête du panneau (`comptoir-pay__entete`) affiche désormais le total à
  payer en rappel, pas seulement dans le bandeau latéral du comptoir. « Ajouter un paiement » devenu un
  bouton pleine largeur à bordure pointillée (affordance « zone à cliquer pour ajouter », cohérent
  avec le reste de l'app) plutôt qu'un petit `.btn-secondary` perdu sous la liste.
  - **Repris une deuxième fois** (demande explicite de l'utilisateur) : `ouvrirPaiement()` présélectionnait
    jusqu'ici automatiquement « Espèces » avec le montant total déjà rempli — l'opérateur n'avait donc
    jamais vraiment à choisir le moyen de paiement pour un encaissement simple. Retiré : la première
    ligne s'ouvre désormais vide (`typePaiement: ''`), exactement comme toute ligne ajoutée ensuite via
    « Ajouter un paiement » — `peutValider()` bloque déjà `Valider` tant qu'un moyen n'est pas choisi sur
    chaque ligne, donc rien d'autre à changer côté validation. La case « Montant » reste pré-remplie au
    focus avec le reste dû (`completerDernierMontant()`, inchangé), donc le confort de saisie pour un
    paiement simple ou fractionné en plusieurs moyens (carte puis espèces, etc.) ne change pas, seule la
    présélection automatique disparaît.
  - **Repris une troisième fois, sur capture d'écran** (2 bugs réels, pas seulement un reskin) : le
    champ « Montant » séparé sur une ligne espèces laissait le caissier saisir un montant appliqué
    (ex. 500) déconnecté du « Montant reçu » (ex. 300) réellement tapé juste à côté — `Valider` restait
    cliquable alors que le client n'avait physiquement donné que 300 sur les 500 dus, et ajouter un
    deuxième moyen de paiement pouvait même faire passer le bandeau du bas en `-200` (les deux montants
    s'additionnaient sans jamais tenir compte du reçu). **Le champ « Montant » disparaît entièrement
    pour une ligne espèces** — déjà affiché en haut du panneau (« À payer »), il était redondant — et
    `montantApplique(index)` (nouvelle méthode) calcule à la place ce qui est réellement crédité sur le
    total : pour un moyen non-espèces, le montant saisi tel quel ; pour les espèces, le reçu plafonné à
    ce qu'il reste à couvrir une fois les lignes précédentes du tableau décomptées (ordre d'ajout = ordre
    d'encaissement réel) — l'éventuel surplus devient de la monnaie à rendre, jamais un montant à
    resaisir à la main. `totalPaiements()`/`peutValider()`/le payload envoyé au serveur (`valider()`)
    utilisent tous ce montant calculé plutôt que le champ brut — `Valider` ne s'active donc plus tant que
    les espèces réellement données ne couvrent pas leur part, corrigeant le premier bug, et le second
    (addition erronée) disparaît avec lui puisque la ligne espèces ne peut plus revendiquer plus que ce
    qu'elle a reçu. Bandeau du bas simplifié à deux états seulement (plus le troisième état "exact, zéro
    rendu" devenu inutile vu qu'il se confond visuellement avec le second) : « Reste à payer » tant que
    `resteAPayer() > 0`, sinon **« À rendre au client »** (toujours ce libellé une fois le dû couvert,
    même à 0 — demande explicite de l'utilisateur, remplace l'ancien « Reste à payer : 0 » qui prêtait
    à confusion une fois la vente entièrement couverte).
  - **Budget CSS du composant dépassé pendant cette passe** (nouvelles règles `.comptoir-paycard*`/
    `.comptoir-pay__*` en plus de l'existant) — réduit sous le seuil d'erreur de 10 Ko (`angular.json`)
    en retirant les déclarations les moins essentielles (icône dédiée par moyen de paiement, bouton de
    fermeture séparé du panneau — le clic sur le fond assombri et "Annuler" suffisent déjà) et en
    arrêtant d'appliquer `$font-mono` (pile de polices la plus longue du repo, coûteuse à répéter)
    à des éléments secondaires qui n'en avaient pas vraiment besoin. Même esprit que la réduction déjà
    notée sur ce fichier § « Écran de vente » — un avertissement à 8 Ko reste toléré, l'erreur à 10 Ko
    non.
- **Recherche produit cliquable** : la ligne entière du tableau de résultats (`comptoir__candidat-row`)
  déclenche maintenant `ajouterProduit(produit)` au clic ou à `Entrée` (`tabindex="0"`,
  `aria-label` repris de la clé déjà existante `COMPTOIR.AJOUTER`) — le bouton « Ajouter » séparé a été
  retiré plutôt que gardé en double (un bouton cliquable À L'INTÉRIEUR d'une ligne elle-même cliquable
  aurait déclenché l'ajout deux fois via la propagation de l'évènement `click`), remplacé par un simple
  « + » visuel non interactif (`aria-hidden`) qui sert d'indice.
- Vérifié par `ng build` (compilation propre, budget CSS repassé sous l'erreur) et relecture ligne à
  ligne des trois fichiers — **vérification visuelle en navigateur toujours pas faite** (Claude-in-
  Chrome resté déconnecté sur cette passe aussi) : en particulier le pointillé de remplissage sur le
  ticket et le rendu des cartes de paiement en largeur `92vw`/mobile restent à confirmer à l'œil.

### `vente-detail` séparé en deux vues — détail normal et reçu imprimable

Demandé explicitement par l'utilisateur après la refonte en ticket (§ ci-dessus) : la précédente passe
avait stylé **tout l'écran** comme un reçu de caisse (carte centrée, mono partout) — correct pour ce
qui sort de l'imprimante, mais pas pour consulter une vente à l'écran, où l'utilisateur veut le même
langage visuel que les autres écrans de détail (`commande-detail`, `lot-detail` : bandeau d'identité,
cartes de section) plutôt qu'un fac-similé de papier.

- **Deux blocs désormais dans le même template, un seul affiché à la fois selon le média** :
  `.vente-ecran` (bandeau d'identité + cartes « Produits vendus »/« Paiements » + actions, visible à
  l'écran) et `.ticket` (le reçu, `display:none` par défaut) — un seul `@media print` bascule les deux
  (`.vente-ecran{display:none}`, `.ticket{display:block}`). Pas de dynamique TS : les deux vues
  partagent exactement les mêmes données déjà chargées (`vente()`/`parametre()`), seul le CSS décide
  laquelle le navigateur affiche à l'écran vs. sur le papier — `logique du composant (.ts) inchangée`.
- **Bouton dédié « Imprimer le ticket »** (`IMPRIMER`, reformulé depuis le simple « Imprimer ») dans les
  actions de la vue normale — toujours `imprimer() { window.print() }`, le changement est uniquement
  dans ce que `@media print` révèle désormais.
- **Le reçu imprimé perd trois choses** volontairement absentes d'un ticket client réel : le badge de
  statut (plus jamais le mot « Finalisée »/« Annulée » imprimé), la répartition FEFO par lot (traçabilité
  interne, utile à l'écran via `lot-detail` mais pas un argument de vente pour le client), et les motifs
  (ordonnance/annulation, également internes). Les trois restent affichés dans `.vente-ecran` — rien
  n'est perdu, seulement déplacé hors du papier.
- **Le reçu gagne une vraie identité d'enseigne** : `<img [src]="parametre.logo.data">` (le logo de
  l'OFFICINE, `Parametre.logo` — à ne pas confondre avec `shared/logo/` qui est la marque Molecule+
  elle-même, jamais montrée sur un document client) + `pharmacieNom` en tête, `pharmacieTelephone`/
  `pharmacieAdresse` en pied de ticket plutôt que tout regroupé en tête comme dans la version
  précédente. Chaque bloc (logo, nom, bloc pied entier) est gardé par un `@if` sur le champ réel plutôt
  qu'affiché inconditionnellement dès que `GET /parametres` répond — vérifié contre l'instance de dev
  réelle, où ces trois champs sont encore vides : sans ce garde, le reçu aurait affiché un en-tête vide
  à la place du nom de l'enseigne.
- Vérifié par `ng build` (compilation propre) et par appel API direct contre une vente réelle
  (`#7`, 1 ligne avec lot + motif d'ordonnance, 2 moyens de paiement) : la vue normale affiche
  correctement le lot et le motif (absents du template du reçu, confirmé par relecture), les deux
  paiements et leur total recalculé correspondent au total stocké. **Vérification visuelle en
  navigateur non faite** (Claude-in-Chrome déconnecté) — en particulier le rendu du logo (absent en
  base de dev actuellement, donc jamais exercé) et le détourage du `@media print` sur une vraie
  impression restent à confirmer à l'œil dès que possible.

**Pied de ticket réordonné** (demande explicite de l'utilisateur, sur capture d'écran) : poste/opérateur
(ex. « Comptoir Navigateur · Pharmacien Titulaire ») vivait jusque-là dans l'en-tête, sur la même ligne
que la date — déplacé en pied de ticket, juste avant le téléphone/l'adresse de l'officine, pour que
l'en-tête ne garde que l'essentiel (enseigne, numéro, date) et que le pied regroupe tout ce qui identifie
*qui/où* a fait la vente. `.ticket__meta` ne montre plus que la date ; `.ticket__pied` s'affiche
désormais inconditionnellement (poste/opérateur viennent de `v`, pas de `parametre()`), le
téléphone/l'adresse restant conditionnels à `parametre()` comme avant.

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

**Correctif après coup : `.data-table-wrap` recappé à 1100px, puis décappé.** Laisser `.page` pleine
largeur était la bonne décision, mais un tableau à 5-6 colonnes a une largeur de lecture naturelle,
comme un formulaire : même logique que `.form-card`/`.search-bar`. Valeur reprise telle quelle de
l'ancien `.page` (1100px). **Revenu en arrière ensuite sur demande explicite de l'utilisateur** («
toute la largeur partout ») : le plafond de 1100px a été retiré de `.data-table-wrap`, qui s'étire
maintenant sur toute la largeur de `.page` comme n'importe quel autre tableau de l'app — seul
`.form-card`/`.search-bar` gardent leur largeur de confort de lecture/saisie, un formulaire à un seul
champ n'ayant pas le même problème qu'un tableau dense.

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

### Logo Molecule+ — `shared/logo/`

Fourni par l'utilisateur sous forme de charte complète (`Molecule+ — Charte du logo.docx` : grille
vectorielle 64×64, coordonnées, couleurs, typographie, 4 déclinaisons, règles d'usage) — pas une image,
un vrai cahier des charges, repris intégralement dans `docs/logo/charte-logo.md` et implémenté en SVG
inline plutôt qu'en asset bitmap (`shared/logo/logo.component.ts`, `@Input() variant: 'principal' |
'sombre' | 'icone' | 'monochrome'`, `avecNom`, `taille`).

- **Couleurs volontairement indépendantes de la palette de l'app** (vert accent `#0B7A5E`/bleu nuit
  `#0F172A` de la charte, contre le vert apothicaire `#1F6F54` de `_theme-vars.scss`) — décision actée
  explicitement avec l'utilisateur : le logo garde ses propres couleurs partout où il apparaît, l'UI
  (boutons/badges/sidebar) garde sa palette existante. Pas de retheme de l'app.
- **Posé à trois endroits**, chacun avec la déclinaison que la règle d'usage de la charte prescrit pour
  son fond : `login.component.html` (`.login-card__brand`, fond blanc → `principal`, remplace l'ancien
  mark ad hoc « M+ »/`.login-card__logo`, supprimés avec `MatIconModule` — plus utilisé dans ce
  composant depuis ce changement, `@angular/material` reste nécessaire pour `MatDialog` ailleurs),
  `sidebar.component.html` (`.sidebar__logo`, posé sur `$gradient-sidebar` → `monochrome`, « fond vert
  de la marque » au sens de la charte même si ce n'est pas le même vert ; remplace `.sidebar__mark` +
  `.sidebar__logo-text`/`-title` et le token `--color-sidebar-mark-text`, tous supprimés des 3 thèmes),
  `public/favicon.svg` (+ `favicon.ico` en repli via `rel="alternate icon"`, le composant Angular ne
  pouvant pas servir un favicon) → `icone`, dupliqué en SVG statique.
- **`iconOnly` piloté par données, pas par CSS `display:none`** : `[avecNom]="!iconOnly"` sur
  `<app-logo>` dans la sidebar (réutilise le getter déjà existant) plutôt qu'une règle `.sidebar--
  collapsed .sidebar__logo-text { display:none }` comme avant — le composant logo ne connaît que son
  propre variant/avecNom, jamais l'état de la sidebar.
- **Police Space Grotesk** (Semi-Bold/Bold) chargée dans `index.html`, réservée au logotype
  (`.logo__nom`) — jamais répandue dans le reste de l'UI, même logique de retenue que `$font-display`
  (Fraunces) pour les titres.
- **Resté à définir** (absent de la charte reçue) : taille minimale d'affichage, zone de protection
  autour du logo — noté dans `docs/logo/charte-logo.md`, à reprendre si la charte est complétée.
- Vérifié par `ng build` (compilation propre) — **vérification visuelle non faite** (Claude-in-Chrome
  déconnecté), à confirmer dès que possible : les 3 emplacements, et en particulier le rail replié de
  la sidebar (icône seule, sans le nom).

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
  quelques endroits « fond teinté + texte ») restent à confirmer à l'œil avant de considérer ce thème
  sombre définitivement abouti. (`.sidebar__mark`, le cas qui avait motivé cette remarque à l'origine,
  n'existe plus depuis la section « Logo Molecule+ » plus haut — remplacé par `<app-logo>`.)

## Administration et Paramètres — menu fusionné

Demandé explicitement par l'utilisateur : la sidebar et le tableau de bord affichaient deux
entrées distinctes (« Administration » → comptes, « Paramètres » → identité de l'officine/
fiscalité) pour exactement le même public (`MODULE_ACCESS.admin` et `.parametres` sont tous
deux `ecriture: [TITULAIRE, ADMIN]`, vérifié avant de fusionner). Fusionnées en une seule
entrée de navigation.

- **`core/structure/dashboard-modules.ts`** : l'entrée `ModuleName.PARAMETRES` du catalogue
  (`DASHBOARD_MODULES`) est retirée ; `ModuleName.ADMIN` gagne `subLinks` (Comptes / Identité
  de l'officine / Fiscalité) qu'elle n'avait pas avant (lien direct unique). Entièrement pris
  en charge par le code générique déjà en place (sidebar accordéon, carte de tableau de bord
  avec sous-liens) — **aucune modification** de `sidebar.component.ts`/`.html` ni de
  `dashboard.component.html`, les deux ne font que lire `DASHBOARD_MODULES` via
  `accessibleDashboardModules()`.
- **`ModuleName.PARAMETRES` reste un module à part entière pour les guards** —
  `app.routes.ts` garde `moduleAccessGuard(ModuleName.PARAMETRES)` sur `/parametres/**`
  inchangé, de même que `MODULE_ACCESS.parametres`. Seule la navigation (sidebar + tableau de
  bord) fusionne les deux entrées ; les droits d'accès et les deux modules déclaratifs
  restent séparés, exactement comme avant.
- **Icône `parametres` retirée** (`DashboardModuleIcon`, `module-icon.component.ts`) — plus
  aucun appelant une fois l'entrée de catalogue supprimée, vérifié par recherche globale
  avant suppression. Clés i18n mortes `DASHBOARD.MODULES.PARAMETRES.NAME`/`DESC` retirées des
  deux langues pour la même raison — `PARAMETRES.CENTRE.TITLE`/`FISCALITE.TITLE` (utilisées
  par les nouveaux sous-liens) restent, ce sont des clés différentes du module `parametres`
  lui-même, toujours affichées sur leurs écrans respectifs.
- Vérifié par `ng build` (compilation propre) et recherche globale confirmant
  `ModuleName.PARAMETRES` ne subsiste que dans le guard de route et `MODULE_ACCESS` — **vérification
  visuelle en navigateur non faite** (Claude-in-Chrome déconnecté), à confirmer dès que
  possible : en particulier que le sous-lien « Comptes » ouvre bien l'accordéon « Administration »
  et que l'auto-dépliage fonctionne aussi en arrivant directement sur `/parametres/fiscalite`.

## Icônes d'action — `shared/action-icon/`

Demandé explicitement par l'utilisateur ("rends l'expérience plus intéressante") : pose une petite
icône devant le libellé de pratiquement tous les boutons/liens d'action nommés du repo (Nouveau,
Modifier, Désactiver/Activer, Rechercher, Importer/Télécharger un modèle, Envoyer, Clôturer/Fermer,
Réceptionner, Annuler, Enregistrer/Valider, Voir, Retirer une ligne) — jusque-là seuls quelques écrans
(`vente-detail`, `vente-comptoir` après ses dernières refontes) avaient des icônes, le reste du repo
n'en avait aucune.

- **`shared/action-icon/action-icon.component.ts`** — composant générique à un seul `@Input() nom`
  (type `NomIconeAction`, union fermée), même esprit que `shared/module-icon`/`shared/retour` :
  aucune règle métier, l'écran appelant choisit l'icône. Le SVG lui-même est un `@switch` sur `nom`
  dans le template (pas un `[innerHTML]`+`DomSanitizer` — plus simple et pas de contournement de
  sanitisation à justifier pour du balisage 100% statique). Taille (14px) et alignement
  (`:host { display:inline-flex; vertical-align:middle }`) fixés une fois pour toutes sur le
  composant lui-même — **zéro CSS à ajouter dans les écrans appelants**, ce qui compte en particulier
  pour `vente-comptoir.component.scss`, déjà proche du seuil d'erreur de budget (voir § paiement
  ci-dessus) : poser `<app-action-icon>` dans ce fichier n'y ajoute pas un octet.
- **Vocabulaire fixé une fois** (`NomIconeAction`) plutôt que choisi au cas par cas par écran :
  `edit` (Modifier), `power` (Désactiver/Activer — même icône pour les deux sens, un toggle reste un
  toggle), `plus` (Nouveau/Ajouter une ligne), `search` (Rechercher), `x` (Annuler/Retirer une ligne),
  `check` (Enregistrer/Valider/Confirmer/Terminer), `send` (Envoyer une commande), `lock`
  (Clôturer/Fermer une session/Ouvrir une session/Changer son mot de passe — famille "sécurité"),
  `package` (Réceptionner/Réassort), `eye` (Voir, dans les listes), `download` (Télécharger un
  modèle), `upload` (Importer CSV/Excel/changer un logo).
- **Deux composants partagés gagnent l'icône une seule fois, pour tout le repo** : `shared/csv-import/`
  (`upload`/`download`) et `shared/import-fichier/` (mêmes icônes) — modifiés une seule fois chacun,
  l'icône apparaît automatiquement partout où ils sont déjà posés (`produit-list`/`fournisseur-list`
  pour le premier, `reception`/`inventaire-form` pour le second) sans toucher à ces quatre écrans.
- **`.data-table__actions a`/`button` et `.csv-import__modele` passés en `inline-flex`+`gap`**
  (`_shared-ui.scss`) — étaient de simples éléments en ligne (texte seul) ; passer leur **propre**
  affichage en flex n'a aucun effet sur la colonne de table qui les contient (`display:table-cell`
  reste sur le `<td>` parent, seul point qui avait cassé la mise en page la dernière fois qu'un
  `display` a été touché ici, voir § Largeur des écrans) — vérifié avant de faire ce changement, pas
  après.
- **Posé sur ~25 écrans** (listes, formulaires, détails) : référentiel (produits/fournisseurs),
  admin (comptes), approvisionnement (commandes liste/détail/formulaire, réassort, réception),
  stock-lots (lots/livraisons/inventaires listes, formulaire d'inventaire), vente-caisse (accueil,
  comptoir, détail de vente, session liste/détail), profil, paramètres (centre/fiscalité). **Non
  touché, volontairement** : les dialogues génériques (`shared/confirm`, `shared/prompt`, `shared/aide`)
  dont les boutons Annuler/Confirmer/Fermer sont contextuels à chaque appel et n'ont pas de sens fixe
  à illustrer ; les petits boutons « × » déjà glyphe-seuls (suppression de ligne de panier/paiement
  dans `vente-comptoir`) qui ont déjà leur propre convention visuelle; les liens « Voir » déjà pourvus
  d'un indice directionnel (`lot-detail`, `livraison-detail`, `inventaire-detail` : flèche « → » ou
  icône SVG déjà posée).
- Vérifié par `ng build` (compilation propre, aucune nouvelle erreur de budget CSS introduite,
  confirmé à l'identique à 9,79 Ko sur `vente-comptoir`) — **vérification visuelle en navigateur non
  faite** (Claude-in-Chrome déconnecté) : l'alignement icône/texte sur les différents contextes
  (bouton plein, lien de table, `<label>` de fichier) reste à confirmer à l'œil.

## Module `alertes` (lot 4)

Démarré sur demande explicite de l'utilisateur ("on démarre les alertes"), puis **complété**
("complète tout") après un état des lieux de ce qui manquait. `docs/metier-officine.md` §11 prévoit
15 types : **13 sont détectés**. Voir `molecule-plus-back/CLAUDE.md` § module `alertes` pour le
modèle, la détection et le contrat HTTP.

Les 2 types restants n'attendent pas un réglage mais une collection qui n'existe pas : **#13**
(mouvement stupéfiant injustifié) attend le registre des stupéfiants (§9.3, explicitement hors scope
du module ordonnances), **#14** (crédit client dépassé) attend un modèle `Client` avec son plafond
(§10). Les construire pour satisfaire une alerte serait les modéliser à l'envers — et exactement le
genre d'anticipation que ce repo évite.

**Ce que la première tranche croyait bloqué et ne l'était plus.** Son commentaire de scope listait 7
types « dépendant de modules pas encore construits » ; depuis, les lots 3 et 5 ont livré la vente,
les ordonnances et l'inventaire. Trois de ces types ne demandaient en fait **aucune nouvelle
donnée**, seulement de regarder celles déjà présentes : #10 marge négative (`prixVenteTTC` <
`prixAchatHT`, qui *est* le PMP), #11 fiche incomplète (`Produit` seul), #6 dormant (l'historique de
vente existe depuis le lot 3). Un quatrième, #15 contournement, n'a demandé aucun ajout non plus :
`Vente.lignes[].motifOrdonnance` *était* déjà la trace d'une délivrance sans ordonnance (§4, « le
contournement est tracé, pas interdit »). Leçon à retenir pour les prochains lots : un commentaire
« bloqué par un module manquant » se périme en silence — le revérifier avant de le recopier.

- **`module-access.ts` élargi à `CAISSIER`/`MAGASINIER`** (seule modification de la matrice d'accès de
  ce lot) : le type #5 « lot rappelé » a pour destinataire « Titulaire, **tous les postes** » (§11), et
  une alerte qu'un caissier ne peut pas lire ne l'empêche pas de délivrer le lot rappelé. Ils ne voient
  que les alertes dont leur rôle est destinataire (filtre côté serveur), donc en pratique ce seul type.
  - **Effet de bord qui corrige un vrai défaut** : `ADJOINT` avait l'accès `destinataire` depuis la
    matrice §4 initiale, mais **aucun des 8 types de la première tranche ne le ciblait jamais** — un
    adjoint voyait donc la cloche du châssis et une liste systématiquement vide. #5 est le premier
    type qui l'atteint réellement.
  - La même table existe côté backend (`app/structure/module-access.js`) : synchronisation manuelle,
    comme documenté pour `module-access.ts`/`.js` depuis le premier module.
- **`core/types/Alerte.ts`** (reflet du modèle backend) + **`core/structure/alerte-labels.ts`**
  (labels/badges par `type`/`criticite`/`statut`, même pattern `Record` que
  `commande-fournisseur-labels.ts` — français en dur, pas d'i18n, cohérent avec le précédent déjà
  établi pour ce genre de fichier) + **`services/alertes/alerte.service.ts`** (`listPagine()` —
  redéclenche la détection côté serveur à chaque appel, voir backend — `compte()`, `marquerVue()`,
  `traiter()`, `ignorer(motif)`).
- **`alerte-list.component`** — écran unique pour cette première tranche (pas de détail séparé par
  alerte, le message suffit) : tableau filtrable (statut/criticité/type), lien « Voir » vers le
  document d'origine quand `documentType`/`documentId` se résolvent (même mapping que
  `lienDocument()` de `lot-detail`, étendu à `Produit`/`Inventaire`/`SessionCaisse`/
  `CommandeFournisseur`), et les trois actions explicites de la state machine du §11 — « Marquer vue »
  (seulement si `nouvelle`), « Traiter » (aucun motif), « Ignorer » (motif obligatoire via
  `shared/prompt`, même mécanique que l'annulation de vente). **Aucune transition implicite** :
  ouvrir l'écran ne marque rien "vue" tout seul — décision volontaire, cohérente avec le reste de
  l'app (confirmations explicites partout, jamais d'effet de bord caché) plutôt qu'un comportement
  "notification center" qui aurait fait disparaître le signal "nouvelle" avant même d'avoir été lu.
- **L'action attendue est affichée, pas seulement stockée** (`alerte.actionAttendue`, §11) : sous le
  message, dans un `.alerte-action` à liseré vert et en couleur de texte normale — pas en `muted`
  comme le constat. Le message décrit, l'action dit quoi faire ; les distinguer visuellement est tout
  l'intérêt d'avoir séparé les deux champs.
- **Statut `resolue` → libellé « Rentrée dans l'ordre »** (`alerte-labels.ts`), pas « Résolue » :
  dire au pharmacien ce qui s'est passé (la cause a disparu toute seule) plutôt que de nommer un état
  de machine, et surtout ne pas laisser croire que quelqu'un a agi. Badge `muted`, et la date de
  résolution affichée sous le message.
- **Le filtre de statut par défaut s'appelle désormais « Alertes actives », plus « Tous les
  statuts »** — parce que c'est devenu vrai : `GET /alertes` sans `statut` ne renvoie plus que
  `nouvelle`+`vue` (voir backend). Un `state-message` sous la barre de filtres le dit explicitement
  tant qu'aucun statut n'est choisi, pour que « il manque des lignes » ne soit jamais une surprise.
  L'ancienne clé `FILTER_STATUT_TOUS` a été retirée des deux fichiers i18n plutôt que laissée à
  mentir.
- **`lienDocumentAlerte(alerte, roles)` prend maintenant les rôles** — changement de signature
  volontairement non optionnel, appliqué aux deux appelants (`alerte-list` et la cloche du châssis).
  Être destinataire d'une alerte n'implique pas avoir accès au module qui porte son document : le cas
  réel est #5, dont le caissier est destinataire alors qu'il n'a **aucun** accès à `stock-lots`. Sans
  ce contrôle, son lien « Voir » l'envoyait sur une route gardée qui le renvoie au tableau de bord —
  un cul-de-sac silencieux, pire que pas de lien. Le lien est donc masqué quand le rôle ne peut pas
  ouvrir la cible (`MODULE_PAR_DOCUMENT` + `hasModuleAccess`), ce qui vaut pour toute combinaison
  future type/rôle, pas seulement celle-ci.
- **`documentType: 'Vente'`** ajouté au mapping (alerte #15) → `/vente-caisse/ventes/:id`.
- **Bouton « Rafraîchir »** (`POST /alertes/detecter`), conséquence directe du planificateur posé
  côté backend : lire ne déclenche plus de détection, donc ouvrir cet écran ne recalcule plus rien
  — et ouvrir la cloche du châssis ne coûte plus un balayage du catalogue. Sans ce bouton, un
  pharmacien qui vient de réceptionner une livraison devrait attendre le prochain tour d'horloge
  pour voir la rupture disparaître, **sans aucun moyen de savoir combien de temps**. Le texte sous
  les filtres le dit en clair : les alertes sont recalculées en arrière-plan même quand personne
  n'est devant l'écran, « Rafraîchir » force un recalcul immédiat.
- **Criticité `critique` a enfin sa propre classe de badge** (`.badge--critique`, aplat rouge
  plein) : elle partageait `badge--danger` avec `haute`, donc les deux niveaux les plus graves
  étaient *visuellement identiques* sur la même liste — un rappel de lot ressemblait à une marge
  négative. Aucune couleur ajoutée aux tokens, seul le contraste change.
- **Les trois actions affichent enfin leurs échecs.** Elles faisaient
  `error: () => this.travailEnCours.set(null)` : le bouton se réactivait et **rien** ne
  s'affichait. Un « Traiter » refusé par le serveur (409 sur une alerte qu'un collègue vient de
  clore) passait pour un clic qui n'a pas pris — le pire des retours sur un écran où l'on
  enchaîne les gestes. `echecAction()` remonte le message du serveur, ou une clé i18n à défaut.
- **`dashboard-modules.ts`** : `ALERTES` passe de `{lotLabel: 'Lot 4', routerLink: null}` à
  `{lotLabel: null, routerLink: ['/alertes']}` — sidebar et tableau de bord le reflètent
  automatiquement via `accessibleDashboardModules()`, même mécanisme que tous les modules précédents.
  Route ajoutée directement dans `app.routes.ts` (pas de sous-fichier de routes dédié, écran unique
  pour l'instant — même pattern que `/profil`), gardée par `moduleAccessGuard(ModuleName.ALERTES)`.
- **Écran de paramétrage des seuils : `/parametres/alertes`** (`parametres/alertes/
  parametres-alertes.component.*`, 3e entrée du module `parametres` après Centre et Fiscalité). Quatre
  champs — écart d'inventaire toléré, écart de caisse toléré, heure de fermeture, jours sans vente —
  calqués sur `fiscalite.component` (`.seuil-champ` à 220px, `font-mono`, même structure
  `form-card`/`form-section`).
  - **Chaque champ porte un texte disant ce que vaut la valeur laissée vide**, pas un simple libellé :
    les défauts (0, 0, vide, 90) reproduisent exactement le comportement d'avant l'existence du
    réglage, et un titulaire doit pouvoir comprendre « 0 » comme « tout me signaler » plutôt que
    comme « champ non rempli ».
  - **Placé dans `parametres`, pas dans `alertes`** : c'est un réglage d'officine décidé par le
    titulaire, pas une action sur une alerte — et `MODULE_ACCESS.alertes` n'a qu'un niveau
    `destinataire`, qui n'autorise aucune écriture.
  - L'aide contextuelle dit la seule chose vraiment utile sur ces curseurs : trop bas on reçoit du
    bruit et on finit par tout ignorer, trop haut un vrai problème passe inaperçu — à ajuster après
    quelques semaines d'usage, pas le premier jour.
- **Déclaration de rappel sur `lot-detail`** (prérequis de l'alerte #5) : bouton « Déclarer un
  rappel » dans `page-header__actions`, visible seulement si `peutDeclarerRappel()`
  (`ROLES_DECLARATION_RAPPEL` = Titulaire seul, nouveau `core/structure/stock-lots-roles.ts` sur le
  modèle de `approvisionnement-roles.ts`) **et** si `rappelPossible(lot)` — le serveur renvoie `409`
  sur un lot déjà rappelé ou déjà sorti du stock, autant ne pas proposer le bouton. Motif obligatoire
  via `shared/prompt`, même mécanique que « Ignorer » une alerte et que l'annulation de vente.
  - Quand `lot.rappel` existe, un **bandeau rouge** s'affiche au-dessus du bandeau de péremption,
    avec la même anatomie (icône ronde + texte) mais sans palier : un rappel est grave ou n'existe
    pas. Motif, déclarant et date dedans.
  - **Pas de « lever le rappel »**, volontairement — §17 entrée 23 pose la question au métier.
- Vérifié en conditions réelles, **y compris l'API complète de ce lot** : la base de dev était vide
  (0 produit), donc un jeu de données déclenchant un type à la fois a été construit, puis les routes
  réelles exercées. Les **11 types détectables** le sont, chacun avec son `actionAttendue`, et la
  répartition par rôle correspond exactement au §11 : Titulaire 8, Gestionnaire 6, Caissier 1
  (le lot rappelé, et rien d'autre), Adjoint 1, Comptable `403`. Auto-résolution vérifiée dans les
  deux sens (rupture réapprovisionnée → `resolue` ; fiche complétée via `PUT /produits/:id` →
  `resolue` ; écart de caisse laissé actif malgré un relèvement de tolérance, comme voulu). Détail
  complet dans `molecule-plus-back/CLAUDE.md`. **Vérification visuelle en navigateur non faite** pour
  les trois écrans touchés (liste d'alertes avec action attendue, `/parametres/alertes`, bandeau de
  rappel sur `lot-detail`) — `ng build` passe, mais l'apparence reste à confirmer.
- Première tranche, vérifiée à l'époque : appel direct de `GET /api/alertes`
  contre la vraie base de dev (données accumulées pendant toute cette session) a détecté correctement
  des alertes réelles (péremption proche sur 2 lots, écarts de caisse sur 6 sessions, un écart
  d'inventaire, une session non fermée) ; `CAISSIER` → `403` ; `traiter`/`ignorer` exercés sur de
  vraies alertes puis une nouvelle détection confirmée les laisser closes tout en laissant la
  condition sous-jacente ouvrir un nouvel épisode (dédup par clé, pas par id figé). **Vérification
  visuelle en navigateur non faite** (Claude-in-Chrome déconnecté) — à confirmer dès que possible,
  en particulier le rendu des trois boutons d'action conditionnels dans la colonne Actions.

## Châssis : en-tête avec identité et notifications

Demandé explicitement par l'utilisateur ("un header avec le nom de la personne connectée, une icône
bell... montrer les notifications qui n'ont pas été vu"). Étend `layout/shell/shell.component.*`
(jusque-là un simple bouton de repli de sidebar) plutôt que de créer un composant séparé — même
raisonnement que `.shell__bandeau-succes` (le bandeau de succès), chrome applicatif à un seul
endroit, pas un composant partagé.

- **Identité** : `.shell__utilisateur` — avatar rond en initiales (`core/structure/initiales.ts`,
  extrait de `profil.component.ts` qui dupliquait exactement la même logique, maintenant réutilisé
  aux deux endroits) + nom complet, lien vers `/profil` (cohérent avec l'avatar cliquable déjà posé
  sur l'écran profil lui-même).
- **Cloche de notifications** : branchée directement sur le module `alertes` déjà construit (§ ci-
  dessus) — pas une nouvelle collection "notification" générique, les types d'alerte *sont* les
  notifications de l'app pour l'instant. `ModuleName.ALERTES` gardé derrière
  `peutVoirAlertes()` (`hasModuleAccess`, même garde que la route) : un rôle sans accès ne voit tout
  simplement pas la cloche plutôt que de cliquer dessus et recevoir un 403.
  - **Le Caissier n'est plus ce rôle-là**, contrairement à ce que cette § affirmait : l'alerte #5
    (lot rappelé) a fait de « tous les postes » des destinataires (§11), donc Caissier et
    Magasinier ont désormais accès au module et voient la cloche — avec ce seul type dedans. Seul
    le Comptable reste exclu. Exemple de commentaire qui se périme en silence : il est resté exact
    pendant deux lots puis faux sans qu'une ligne de code de cette § ne change.
  - **Un clic sur une notification dont le document est inaccessible retombe sur `/alertes`** au
    lieu de ne rien faire : le cas réel est précisément le caissier sur un lot rappelé, qui n'a
    aucun accès à `stock-lots`. Avant, le panneau se fermait et la navigation n'avait pas lieu —
    un geste sans effet visible, qui se lit comme une interface cassée, pas comme un droit manquant.
  - **Badge = strictement "nouvelle"**, pas "nouvelle+vue"** — `GET /alertes/compte` a gagné un
    paramètre `statut` optionnel côté backend (rétrocompatible : absent, comportement inchangé) pour
    que le badge compte précisément "jamais encore vue", distinct du compte "encore active" déjà
    utilisé ailleurs. Revérifié en conditions réelles : marquer une alerte vue fait passer le badge de
    10 à 9 alors que le compte "actif" par défaut reste à 10.
  - **Panneau d'aperçu** (5 dernières `nouvelle`, `AlerteService.listPagine({statut:'nouvelle',
    limite:5})`) plutôt qu'une liste complète dans un petit popover — « Voir tout » renvoie vers
    l'écran `/alertes` déjà construit pour le reste. Cliquer une notification de l'aperçu la marque
    vue (`marquerVue()`) et suit son lien vers le document d'origine (`lienDocumentAlerte()`, déplacé
    de `alerte-list.component.ts` vers `core/structure/alerte-labels.ts` pour être partagé entre les
    deux endroits sans dupliquer le switch documentType→route).
  - **Pas de planificateur, donc pas de badge temps réel** : le compte se resynchronise à chaque
    navigation (`Router.events` → `NavigationEnd`, même pattern que `currentUrl` dans
    `sidebar.component.ts`) plutôt que par un polling — la détection elle-même ne tourne que sur une
    vraie visite de `/alertes` (voir § module `alertes`), donc le badge reste une approximation entre
    deux visites, limite déjà documentée côté backend, pas une omission silencieuse ici non plus.
  - **Scrim transparent**, pas assombri — `shell__notif-scrim` sert uniquement à capter le clic en
    dehors du panneau pour le refermer ; une notification n'étant pas bloquante contrairement aux
    panneaux modaux de `vente-comptoir`, assombrir l'écran aurait été le mauvais signal.
- Vérifié en conditions réelles (pas seulement `ng build`) : `GET /alertes/compte` et
  `?statut=nouvelle` comparés sur la vraie base de dev avant/après un `POST .../vue`. Le `403`
  `CAISSIER` constaté à l'époque sur `/alertes/compte` n'est plus d'actualité (voir ci-dessus).
  **Vérification visuelle en
  navigateur non faite** (Claude-in-Chrome déconnecté) — à confirmer dès que possible, en particulier
  le positionnement du panneau (`position:absolute` ancré sur `.shell__toolbar`, jamais mesuré à l'œil)
  et son comportement en largeur mobile (`max-width: calc(100vw - ...)`).

**Bordure ajoutée à `.btn-primary`/`.btn-danger`** (demande explicite, séparée) — `button-secondary`
avait déjà une bordure grise, les deux autres reposaient uniquement sur leur dégradé/ombre pour se
distinguer. Chacun reçoit désormais une bordure 2px dans une teinte plus sombre de son propre dégradé
(`$color-primary-dark`/`$color-danger-dark`) plutôt qu'une bordure neutre, pour rester cohérent avec
sa couleur plutôt que d'en introduire une troisième. `box-sizing:border-box` étant global
(`styles.scss`), aucun décalage de mise en page.

**Bordure étendue aux boutons des colonnes Actions** (`.data-table__actions a`/`button`, demande
explicite séparée) — jusque-là des liens/boutons texte sans bordure (`border:none`), appliqués sur
tous les écrans de liste du repo (produits, fournisseurs, comptes, lots, alertes...). `border: 1.5px
solid currentColor` plutôt qu'une couleur fixe — suit automatiquement la couleur déjà définie
(normale, puis la couleur de survol) de chaque lien/bouton sans dupliquer une règle de bordure par
état ; petit padding ajouté (`3px $spacing-2`) pour que la bordure ait de quoi entourer, cohérent
avec le fait que `.data-table-wrap` défile déjà horizontalement (`overflow-x:auto`) si une colonne
Actions à plusieurs boutons devient trop large.

**Bouton « Tout marquer vue »** (`alerte-list.component`, demande explicite) — bascule en masse
(`POST /alertes/marquer-toutes-vues`, nouvelle route backend) toutes les alertes `nouvelle` visibles
par le rôle connecté vers `vue`, **sur l'ensemble**, pas seulement la page affichée (une liste
paginée ne doit pas laisser croire que "tout" ne couvre que ce qui est visible à l'écran). Ne touche
jamais `traitee`/`ignoree` — "tout marquer vue" n'est pas "tout fermer", même principe que les
actions individuelles déjà posées. Recharge la liste après coup (`charger()`) et affiche un bandeau de
succès avec le nombre réellement mis à jour.
- **`FeedbackService` gagne des paramètres d'interpolation optionnels** (`succes(cle, params?)`) —
  jusqu'ici seulement une clé de traduction sans variable. Ce bouton est le premier appelant à avoir
  besoin d'un compte dans son message ("3 alerte(s) marquée(s) vue(s)") ; plutôt que de pré-traduire le
  texte avec `translate.instant()` (ce que le commentaire du service interdisait déjà explicitement :
  "jamais un texte déjà traduit"), le service stocke désormais la clé ET ses params, résolus ensemble
  côté affichage (`{{ cle | translate: feedback.params() }}` dans `shell.component.html`) — tous les
  appelants existants (aucun ne passait de params) restent inchangés.
- Vérifié en conditions réelles (pas seulement `ng build`) : `POST /alertes/marquer-toutes-vues`
  contre la vraie base de dev a fait passer le compte `nouvelle` de 9 à 0 en un appel, confirmé par
  `GET /alertes/compte?statut=nouvelle` avant/après. **Vérification visuelle en navigateur non faite**
  (Claude-in-Chrome déconnecté) — à confirmer dès que possible, en particulier le rendu des boutons
  bordés dans une colonne Actions à 3-4 actions (alerte-list) et le bandeau de succès interpolé.

## Module `ordonnances` (dispensation normale)

Démarré sur demande explicite ("on va vers les ordonnances"). `docs/metier-officine.md` §9 a deux
volets très différents en risque : la dispensation normale (§9.1/§9.2 — prescripteur, patient,
lignes prescrit→délivré, substitution, renouvellement) est buildable directement ; les stupéfiants
(§9.3 — registre, coffre, balance permanente) sont explicitement marqués "à confirmer avant de
coder, conséquences pénales". Scope tranché avec l'utilisateur (`AskUserQuestion` avant de coder,
même démarche que pour `alertes`) : **dispensation normale seulement**, stupéfiants hors scope tant
que les modalités légales Djibouti ne sont pas confirmées. Voir `molecule-plus-back/CLAUDE.md` §
module `ordonnances` pour le détail du modèle/contrat HTTP.

- **`ModuleName.ORDONNANCES` existait déjà** dans `module-access.ts` (`ecriture: [TITULAIRE, ADJOINT,
  PREPARATEUR]`, posé avec la matrice §4 initiale, jamais branché sur un vrai écran jusqu'ici) — même
  trois rôles que `ROLES_DISPENSATION` (`vente-caisse-roles.ts`), aucune nouvelle règle d'accès à
  inventer.
- **`core/types/Ordonnance.ts`** (reflet du modèle backend, `resteADelivrer` et `statut` calculés
  côté serveur, jamais recalculés côté client) + **`core/structure/ordonnance-labels.ts`**
  (`STATUT_ORDONNANCE_LABELS`/`BADGE`, même pattern `Record` que les autres fichiers de labels) +
  **`services/ordonnances/ordonnance.service.ts`** (`creer`/`listPagine`/`get`/`delivrer`/
  `renouveler`).
- **Trois écrans** (`app/ordonnances/`, routes `/ordonnances/liste`, `/ordonnances/nouvelle`,
  `/ordonnances/:id` — pas de route d'édition, une ordonnance déjà créée ne se modifie plus, seule la
  délivrance la fait évoluer) :
  - **`ordonnance-list`** : filtres patient (recherche libre)/statut/plage de dates, même convention
    `filtres-bar`/`search-bar` que tous les autres écrans de liste.
  - **`ordonnance-form`** : création seulement. Lignes dynamiques (produit prescrit/posologie/durée/
    quantité prescrite), même pattern `ajouterLigne`/`supprimerLigne` que `commande-form`.
  - **`ordonnance-detail`** : une carte par ligne avec barre de progression prescrit→délivré
    (`.progres-delivrance`, même forme que `.progres-reception` de `commande-detail` mais composant-
    locale comme chaque écran de détail de ce repo), historique des délivrances par cycle, formulaire
    de délivrance inline (quantité + produit délivré, avec un `<select>` de substitution limité aux
    produits du même `groupeGenerique` — jamais un texte libre, même principe que le rapprochement
    Excel de la réception : choisir parmi des références réelles, pas taper n'importe quoi) + motif
    obligatoire si substitution. Bouton « Renouveler » affiché seulement si `statut === 'soldee'` ET
    un renouvellement reste disponible — garde-fou d'écran, le serveur revérifie lui-même l'épuisement
    et la précocité (l'écran n'est que de l'UX, pas la sécurité, même rappel que partout ailleurs dans
    ce repo).
- **Lien avec `vente-comptoir` : fait dans la tranche suivante** (ce qui suit). La première
  tranche annonçait cette suite comme « la suite naturelle » et laissait `motifOrdonnance` en
  texte libre comme palliatif.

### Délivrance adossée à la vente réelle (§9.2)

Le comptoir et l'ordonnance ne se parlaient pas : le champ `vente` de la délivrance n'était jamais
rempli, et un produit à ordonnance obligatoire se débloquait **uniquement** par un motif de
contournement — même quand l'ordonnance était enregistrée. Conséquence visible : l'alerte #15
signalait « délivré sans ordonnance » sur des dispensations justifiées. Voir
`molecule-plus-back/CLAUDE.md` § dédiée pour le contrat et les contrôles.

- **Le panneau F9 offre maintenant deux voies, dans cet ordre** : « Rattacher une ordonnance
  enregistrée » (recherche par nom de patient — ce que le comptoir a sous les yeux, pas un numéro
  d'ordonnance), puis « Ou délivrer sans ordonnance enregistrée » (la liste fermée de motifs
  existante). Deux `<fieldset>` encadrés plutôt qu'une liste à plat : ce ne sont pas deux champs du
  même formulaire mais **deux décisions exclusives**, et le choix doit se voir avant d'être fait.
- **Seules les lignes servables sont proposées** : il reste quelque chose à délivrer, ET c'est le
  produit prescrit ou un générique du même `groupeGenerique`. Proposer une ligne sans rapport avec
  le produit en main serait une invitation à l'erreur de délivrance. Le serveur ne peut pas faire
  ce tri : il ne sait pas quel produit est en train d'être scanné.
- **Les deux voies s'excluent dans le code aussi** : rattacher efface le motif, choisir un motif
  efface le rattachement. Le serveur le refuserait de toute façon, mais l'écran ne doit pas laisser
  croire qu'on peut avoir les deux.
- **`ligneBloquee()` accepte les deux sorties** — c'est le cœur du changement : avant, la seule
  façon de débloquer une ligne était d'inventer un motif.
- **Le ticket affiche le patient, pas un motif**, sur une ligne rattachée (`badge--info`,
  cliquable pour détacher si l'opérateur s'est trompé d'ordonnance), plus un badge « Substitution »
  le cas échéant.
- **`LigneCaisse.ordonnance` est optionnel à dessein** : un ticket mis de côté (localStorage,
  `vente-attente.service`) avant l'existence de ce champ se relit sans lui. Les libellés
  (`patientNom`, `produitPrescritNom`) y sont recopiés pour que le ticket reste lisible au
  rechargement sans refaire un appel réseau — même raison que `produit` entier plutôt qu'un id.
- **Les deux liens de navigation** : `ordonnance-detail` → « Voir le ticket » sur une délivrance
  qui en a un (absent pour une délivrance saisie depuis cet écran, qui n'a pas de vente derrière
  elle) ; `vente-detail` → l'ordonnance servie, avec son motif de substitution s'il y en a un.
- **Budget de style relevé** (`angular.json`, `anyComponentStyle` : erreur 10 kB → 13 kB) : le
  panneau à deux voies a fait passer `vente-comptoir.component.scss` de 9,79 à 10,74 kB et cassé
  le build. L'avertissement reste à 8 kB pour ne pas perdre le signal — ce fichier est le plus gros
  du repo et le dépassait déjà avant cette tranche. À traiter pour de bon le jour où ce sera une
  vraie dette : en sortant le chrome générique du comptoir vers `_shared-ui.scss`, pas en
  remontant encore le plafond.
- **Vérifié par exécution** (API réelle, base de dev) : vente de 4 sur une ordonnance de 10 →
  délivrance enregistrée avec l'id du ticket, reste 10 → 6, `motifOrdonnance` à `null`, liens
  fonctionnels dans les deux sens, surdélivrance refusée, caissier `403`, et **l'alerte #15 ne
  signale plus que le ticket au motif texte libre**. `ng build` et `ng test` (4/4) passent.
  **Vérification visuelle en navigateur non faite** — en particulier le panneau à deux voies, qui
  est la seule partie réellement nouvelle à l'écran.
- Vérifié en conditions réelles (pas seulement `ng build`) : création d'une ordonnance à 2 lignes,
  délivrance complète avec substitution tracée sur une ligne, délivrance complète de l'autre (statut
  → soldée), renouvellement (cycle → 1, reste revenu à la quantité prescrite, historique du cycle 0
  conservé) — directement contre `POST`/`GET /api/ordonnances*`. **Vérification visuelle en
  navigateur non faite** (Claude-in-Chrome déconnecté) — à confirmer dès que possible, en particulier
  la saisie de délivrance inline (apparition conditionnelle du `<select>` de substitution/motif) et le
  rendu de la barre de progression.

## Filtres de liste — tous les écrans à tableau

Demandé explicitement par l'utilisateur après une critique ("propose-moi des filtres utilisables"
pour chaque écran à tableau) : les 10 écrans de liste du repo n'avaient que ce que chaque module avait
posé au fil de l'eau — certains aucun filtre, d'autres juste un statut. Complété pour que chacun ait au
moins un filtre réellement utile à son usage métier, pas un filtre décoratif.

- **`shared-ui.scss` : nouvelle rangée `.filtres-bar`**, distincte de `.search-bar` (texte libre, 480px,
  soumission explicite). Les selects/dates/cases à cocher d'un filtre s'appliquent tout de suite au
  changement (`(change)="rechercher()"`, qui remet `page` à 1 avant de relancer `charger()` — même
  méthode que la recherche texte) plutôt que d'attendre un clic sur un bouton : il peut y en avoir
  plusieurs à la fois, et contrairement au texte libre il n'y a pas de risque de spam de requêtes à
  chaque frappe. Les selects déjà posés avant cette passe (statut de `commande-list`, `lot-list`,
  `livraison-list`) gardent leur comportement "soumission du formulaire" existant, pour ne rien casser
  de déjà testé — seuls les *nouveaux* filtres suivent la règle "s'applique tout de suite".
- **`SHARED.FILTRES.DATE_DU`/`DATE_AU`** : clés i18n génériques pour toute plage de dates (5 écrans en
  ont une), plutôt que dupliquer "Du"/"au" dans chaque namespace de module.
- **Par écran** (service `listPagine()` + route backend, les deux systématiquement) :
  - **Produits** : rayon, liste réglementaire, ordonnance obligatoire, indispensable (2 derniers en
    case à cocher "... seulement", pas un `<select>` oui/non/tous — l'état "non" n'intéresse personne
    ici). `GET /produits` avait déjà `rayon`/`enabled` ; `listeReglementaire`/`ordonnanceObligatoire`/
    `indispensable` ajoutés.
  - **Fournisseurs** : type, actif/inactif. `type` ajouté à `GET /fournisseurs` (`enabled` existait).
  - **Comptes** : rôle, actif/inactif — tous deux nouveaux sur `GET /users` (aucun filtre avant).
  - **Commandes fournisseur** : fournisseur (déjà supporté serveur, jamais exposé côté UI) + plage sur
    `dateCommande` (nouveau).
  - **Réassort** : criticité (rupture/indispensable/sous seuil) — filtre sur le tableau déjà construit
    en mémoire (pas une collection Mongo), donc appliqué avant la pagination manuelle existante, pas
    via `utils/pagination.js`. **Bug introduit puis trouvé/corrigé en revérifiant par appel API direct**
    (`?criticite=rupture` renvoyait un produit avec `stockActuel: 28` en plus de la vraie rupture) :
    le découpage par page (`.slice(...)`) retranchait encore de `besoinDetecte` (le tableau complet,
    non filtré) au lieu de `besoinFiltre` — seul l'en-tête `X-Total-Count` utilisait le bon tableau, pas
    les lignes réellement renvoyées. Aucun test manuel en navigateur ne l'aurait forcément montré tant
    que la page affichée restait plausible ; trouvé seulement en comparant le total de l'en-tête au
    nombre réel d'éléments reçus.
  - **Lots** : fournisseur + proximité de péremption (mêmes paliers J-90/J-30 que le badge d'affichage,
    `datePeremption $lte` une date calculée côté serveur).
  - **Livraisons** : plage sur `dateReception` (nouveau ; `fournisseur`/`commandeFournisseur`
    existaient déjà).
  - **Inventaires** : plage sur `dateComptage` + "avec écarts seulement" (`lignes: {$elemMatch: {ecart:
    {$ne: 0}}}` — un inventaire a un écart si une seule de ses lignes en a un, pas besoin de recalculer,
    `ecart` est déjà stocké par ligne).
  - **Ventes** : statut, opérateur, plage sur `dateVente`. L'opérateur ne pouvait pas passer par
    `GET /users` (réservé au module admin, un Caissier n'y a pas accès) — nouvelle route minimale
    `GET /ventes/operateurs` (`Vente.distinct('utilisateur')` puis résolution des noms), gardée par la
    même lecture `VENTE_CAISSE` que le reste de l'écran.
  - **Sessions de caisse** : statut, poste (texte libre avec `echapperRegex` — pas de catalogue de
    postes, voir `models/sessionCaisse.js`), plage sur `dateOuverture`. Aucun filtre n'existait avant.
- **Piège de plage de dates évité partout** : `dateFin` est toujours étendu à `${dateFin}T23:59:59.999`
  avant le `$lte` — sinon un filtre "jusqu'au 10" exclurait silencieusement tout ce qui s'est passé ce
  jour-là après minuit (`new Date("2026-12-10")` vaut minuit UTC, pas la fin de journée).
- **Revérifié après coup par appel API direct** (session authentifiée réelle, `titulaire`/`dev1234`),
  pas seulement `ng build`/`node --check` : chaque nouveau paramètre de requête testé contre la vraie
  base (comparaison du nombre d'éléments reçus à l'en-tête `X-Total-Count`, c'est ce qui a débusqué le
  bug du réassort ci-dessus), plage de dates vérifiée sur une vraie journée de ventes (toutes à
  `2026-12-07`, filtrer sur ce seul jour renvoie bien les 6, preuve que l'extension à `23:59:59.999`
  fonctionne), `poste` vérifié insensible à la casse contre de vraies valeurs ("Comptoir…" vs "Verif
  Fix…"), et accès de `GET /ventes/operateurs` confirmé `200` pour `CAISSIER` (`403` sur `GET /users`
  pour la même session — exactement la raison d'être de cette route séparée). **Toujours aucune
  vérification en navigateur** (Claude-in-Chrome déconnecté) : le rendu visuel des `.filtres-bar` sur
  les 10 écrans reste à confirmer à l'œil.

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
