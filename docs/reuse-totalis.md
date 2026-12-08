# Molecule+ — ce qu'on récupère de Totalis

> **À quoi sert ce document.** Avant de coder un module (voir le découpage en lots de
> `metier-officine.md` §16), regarder ici si Totalis (`E:\git\totalis\totalis` pour le frontend,
> `E:\git\totalis\totalis-backend` pour le backend) a déjà un pattern ou un bout de code récupérable
> — par adaptation, jamais par copie aveugle : Totalis gère une pharmacie *interne* d'hôpital, pas une
> officine, et certains de ses raccourcis sont précisément les anti-patterns que `metier-officine.md`
> interdit.
>
> Issu d'un audit des 17 modules de `totalis/src/app/modules/` et des dossiers
> `totalis-backend/app/{models,routers,services}` correspondants (2026-12-06). Document vivant comme
> le reste de la doc du repo : si un chemin de fichier cité ici bouge ou disparaît côté Totalis, corrige
> l'entrée plutôt que de la laisser pourrir.

## Décision structurante : adopter le pattern NgRx de Totalis tel quel

Totalis n'a pas un NgRx légataire/incohérent — c'est une convention propre, appliquée partout :

- Un dossier **`src/store/<feature>/`** à la racine, pas dans `src/app/` — cohérent avec le
  `baseUrl: "./src/"` que molecule-plus-front a déjà repris de Totalis.
- Un fichier par responsabilité : `<feature>.actions.ts`, `.effects.ts`, `.reducer.ts`,
  `.selectors.ts` (parfois `.state.ts`/`.models.ts`, occasionnellement `.facade.ts`).
- `createReducer`/`on`/`createFeatureSelector`/`createSelector` modernes ; les composants lisent via
  `store.selectSignal(...)` (signals, pas de ballet `async` pipe).
- **Aucune** slice NgRx locale dans `src/app/modules/*` — tout le state métier vit dans
  `src/store/`, les modules ne font que consommer.

**Pour molecule-plus-front** : le jour où un premier module a vraiment besoin d'un store (pas avant —
CLAUDE.md dit explicitement « pas de NgRx store branché » pour l'instant), copier ce découpage de
fichiers au trait près plutôt que d'en inventer un autre. `@ngrx/store`, `@ngrx/effects`,
`@ngrx/store-devtools` sont déjà dans `package.json` ; manque `@ngrx/entity` que Totalis utilise aussi
et qu'il faudra ajouter à ce moment-là.

---

## admin — comptes, rôles, permissions

> **🚧 Statut : en cours.** Comptes + rôles posés des deux côtés (`molecule-plus-back/app/routes/
> users.js` + `app/models/auditLog.js` ; `molecule-plus-front/src/app/admin/`). Le guard générique +
> table déclarative recommandés ci-dessous sont bien le pattern suivi (`module-access.guard.ts` +
> `module-access.ts`), et `auditLog.js` a été repris quasiment tel quel. Pas encore fait :
> réinitialisation de mot de passe, écran de consultation du journal d'audit, garde-fou contre
> l'auto-verrouillage d'un Titulaire. `tokenVersion` existait déjà dans `user.js` avant ce module
> (acté dès le socle d'authentification), donc rien à récupérer de ce côté-là contrairement à ce que
> notait la première version de cette section.

**Dans Totalis.** Le vrai RBAC vit côté **frontend**, pas dans le schéma Mongo (`app/models/admin/role.js`
est un simple nom, le backend ne fait que stocker) :

- `totalis/src/core/structure/role.ts` — enum `Role` avec héritage, `ROLE_LABELS`, regroupements
  (`ROLES_FINANCE`, `ROLES_PHARMACIES`...).
- `totalis/src/core/structure/permission.ts` — enum `Permission` granulaire par action :
  `MEDICAMENT_READ/CREATE/UPDATE/DELETE/VALIDATE/DISPENSE`, `MEDICAMENT_STOCK_READ/UPDATE`,
  `MEDICAMENT_COMMANDE_CREATE/VALIDATE`, `MEDICAMENT_PEREMPTION_READ`, `MEDICAMENT_RETOUR`,
  `CAISSE_OUVERTURE/CLOTURE/RAPPORT`, `PAIEMENT_ENCAISSER/REFUND/VALIDATE`.
- `totalis/src/store/user/auth-user.{actions,reducer,selectors,state}.ts` — state de l'utilisateur
  connecté, avec des **sélecteurs paramétrés** : `selectHasAnyRole(roles: Role[])`,
  `selectHasPermission(permission: Permission)`.
- `totalis/src/core/guard/has-role-guard.guard.ts` — un seul `CanActivateFn` générique, piloté par
  `route.data.module`, résolu contre une table déclarative `MODULE_ROLES`.
- `totalis-backend/app/models/admin/auditLog.js` — `userId/userName`, `action` enum
  (`CREATE/UPDATE/DELETE/LOGIN/LOGIN_FAILED/LOGOUT/PRINT`), `entity/entityId`, `before/after`
  (Mixed), `changedFields`, `route/method/ipAddress`, index composés sur `(entity, createdAt)` et
  `(idCompany, action, createdAt)`.
- `totalis-backend/app/models/admin/user.js` — JWT access + refresh token sur le document user,
  hash bcrypt en `pre('save')`, et un `tokenVersion: Number` qui permet d'invalider tous les tokens en
  circulation d'un coup (déconnexion forcée de toutes les sessions).

**Récupérable, concrètement.**
- Les entrées `MEDICAMENT_*` et `CAISSE_*`/`PAIEMENT_*` de `Permission` sont presque une traduction
  littérale de la matrice de `metier-officine.md` §4 — adapter l'enum, ne pas le redessiner.
- Le couple guard générique + table déclarative `MODULE_ROLES` est exactement le « permission.guard +
  config déclarative » déjà posé comme bonne pratique dans l'architecture Molecule+ : portable
  directement.
- `auditLog.js` est presque copiable tel quel pour `metier-officine.md` §14 (journal d'audit) — juste
  remplacer `idCompany` par la clé de tenant/site retenue pour Molecule+.
- `tokenVersion` sur `user.js` : déjà présent dans `molecule-plus-back` dès le socle d'authentification
  (pas une récupération de ce module-ci), et maintenant activement utilisé par le module admin — la
  désactivation d'un compte l'incrémente pour révoquer immédiatement toute session active, voir
  `molecule-plus-back/CLAUDE.md` § Module admin.

**À ne pas porter.** Le schéma backend `role.js` (trop faible, la vraie logique est dans l'enum
frontend) ; la logique `modulesSontSouscrits` du guard (gating par abonnement SaaS multi-tenant) —
hors périmètre, cf. lot 9 (« multi-site, pas anticipé »).

**Confiance :** haute — fichiers lus intégralement.

---

## Mon profil & Paramètres — préférences personnelles, identité de l'officine

> **🚧 Statut : posé.** `/profil` (mot de passe, thème, langue, libre-service) et `/parametres/{centre,
> fiscalite}` (Titulaire/Admin) construits des deux côtés — voir `CLAUDE.md` § dédiée pour le détail
> (notamment le refactor `_tokens.scss`/`_theme-vars.scss` qui rend la palette swappable à l'exécution).
> **Vérifié par `tsc --noEmit` et `ng build` uniquement** — aucune vérification visuelle en navigateur
> à ce stade.

**Dans Totalis.** Aucun des deux écrans (thème, identité d'établissement) n'existe sous cette forme —
confirmé par une recherche complète avant de coder (`theme`/`langue`/`preferences` : zéro résultat
dans `totalis-backend/app/models/admin/user.js`, un seul champ `theme_color` mort dans une interface
jamais référencée côté frontend). Ce qui EXISTE et a été repris :

- `totalis-backend/app/models/admin/company.js` + `totalis/src/app/modules/admin/branding/**` — un
  modèle `Company` par site (multi-tenant) qui porte à la fois l'identité (nom, adresse...) et le
  branding (`branding.logo`/`branding.logos[]`, un sous-document `{ id, name, data, mimeType, width,
  height, sizeBytes }`). **Le logo est un data URL base64 stocké tel quel dans Mongo** — pas de
  `multer`, pas de stockage cloud, juste `FileReader.readAsDataURL()` côté client
  (`branding.service.ts#fileToLogo`) avec une validation MIME (PNG/JPEG/SVG/WebP) et un plafond de
  200 Ko avant l'envoi.
- `totalis-backend/app/routers/admin/user.js` (`PATCH /user/self/mdp/:id`) — le changement de mot de
  passe en libre-service **re-vérifie l'ancien mot de passe sur un document frais** (`findByCredentials`)
  plutôt que de faire confiance au seul token déjà présenté.

**Récupérable, concrètement — et repris.**
- Le pattern logo-en-base64 est repris à l'identique pour `Parametre.logo`
  (`molecule-plus-back/app/models/parametre.js`) : `molecule-plus-back` n'a **aucune** dépendance
  d'upload (confirmé par recherche avant de coder — ni `multer`, ni équivalent, nulle part), donc en
  ajouter une pour un seul logo de 200 Ko aurait été disproportionné.
- Le re-check du mot de passe actuel avant de le changer est repris à l'identique dans
  `routes/profil.js` (`PATCH /user/moi/mot-de-passe`).

**Volontairement PAS repris.** Le `Company` de Totalis est **multi-tenant** (un document par site/
hôpital) — Molecule+ ne gère qu'une seule officine, donc `Parametre` est un **vrai singleton** (un seul
document, créé à la volée au premier appel), pas une collection avec un filtre par site. Totalis garde
aussi la TVA/fiscalité éclatée implicitement dans ses propres modules métier (facturation) plutôt que
comme un réglage `Company` dédié — rien à en reprendre, `tauxTVADefaut` a été conçu de zéro à partir du
besoin exprimé, pas d'une structure Totalis existante.

**Confiance :** haute — recherche ciblée (greps + lecture des fichiers cités) menée spécifiquement
pour ce module avant de coder, pas une impression générale du reste du dépôt.

---

## referentiel — produits & fournisseurs

> **🚧 Statut : en cours.** Schéma et CRUD posés des deux côtés (`molecule-plus-back/app/models/
> {produit,fournisseur}.js` + routes ; `molecule-plus-front/src/app/referentiel/`). L'anti-pattern
> ci-dessous a bien été évité (aucun champ stock/lot/péremption sur `Produit`). Pas encore fait :
> `barcode.component.ts` n'est pas intégré (pas de scan au clavier/douchette sur le formulaire), et le
> code-barres reste un simple champ texte.

**Dans Totalis.** `totalis-backend/app/models/pharmacie/medicaments.js` : schéma plat, un document
par produit avec `nom, dosage, forme, stock: Number, price, datePeremption: Date, lot: String,
fournisseur, codeBarre, prescriptionRequise, categorie...`.

**Récupérable.** Le vocabulaire des champs (dosage, forme, codeBarre, catégorie,
prescriptionRequise) est une bonne check-list de départ pour la fiche produit (§3).
`totalis/src/app/components/barcode/barcode.component.ts` — générateur/checksum EAN-13
(`ngx-barcode6`), petit et propre, directement réutilisable pour l'affichage/génération de
codes-barres.

**À ne pas porter — anti-pattern à éviter activement.** `medicaments.js` stocke `stock`, `lot` et
`datePeremption` **directement sur le produit**. C'est exactement ce que `metier-officine.md` §3/§6.1
interdit explicitement (« ne jamais stocker une quantité sur la fiche produit »). Acceptable chez
Totalis (dispensation interne, pas de traçabilité multi-lot/FEFO légale à porter) ; copier ce schéma
dans Molecule+ reproduirait la pire erreur de modélisation que le doc métier met en garde contre.

**Confiance :** haute.

---

## approvisionnement — commandes & réception

> **🚧 Statut : en cours.** Commandes + réception posées des deux côtés
> (`molecule-plus-back/app/{models,routes}/commande-fournisseur.js` + `models/{lot,mouvementStock}.js` ;
> `molecule-plus-front/src/app/approvisionnement/`). La state machine `brouillon→envoyée→
> partiellement_livree/livree→soldee` (+ `annulee`) prédite ci-dessous comme « rien à récupérer » a bien
> été construite de zéro, ainsi que le modèle `produit × lot × emplacement` complet (lot 2 du découpage,
> voir `metier-officine.md` §16). Détection du besoin « sur seuil » (`/approvisionnement/reassort`) et
> réception contrôlée (refus de lot par chaîne du froid/état/péremption trop courte, avec contournement
> tracé) également construites depuis — voir `molecule-plus-front/CLAUDE.md`. Pas encore fait : litige
> fournisseur/avoir formel à la réception (un lot refusé disparaît simplement du bon, pas de document
> de litige), proposition calculée de réassort (bloquée tant que la vente n'existe pas, lot 3).

**Dans Totalis.**
- `totalis-backend/app/models/pharmacie/medicamentsLivraison.js` — un document de livraison avec un
  `list[]` de lignes (`nom, lot, datePeremption, quantiteTotal, fournisseur, unite`) et un `type`
  (`"livraison"` vs `"inventaire"` partagent la même collection).
- `totalis-backend/app/models/pharmacie/demandeMedos.js` — demande interne inter-service avec
  `listMedicaments[{ demande, recu, reserve, lot }]` et un `validated: Boolean`.

**Récupérable.** La forme ligne-de-livraison (lot + péremption + quantité par ligne, groupées sous un
document de livraison) est structurellement proche du besoin « ligne de réception → n sous-lignes de
lot » (§5.4) — à adapter directement. Le pattern **demande vs reçu par ligne** de `demandeMedos.js`
(suivre la quantité demandée vs réellement reçue, puis agréger les écarts — voir
`pharmacy.controller.js`, bloc « résumé qualité ») est réutilisable comme *pattern* pour le suivi des
livraisons partielles / reliquats (§5.3), même si l'entité (demande interservice) n'existe pas côté
Molecule+.

**À ne pas porter.** `demandeMedos.js` tel quel — c'est un flux interne hôpital-service-vers-pharmacie
sans équivalent chez Molecule+. Vide à noter : `medicamentsLivraison.js` n'a **aucune commande liée
avec cycle de statut** (brouillon→envoyée→livrée...) — Totalis ne modélise pas du tout le cycle de vie
d'un bon de commande, donc la state machine `brouillon/envoyée/partiellement livrée/livrée/soldée`
de §5.3 n'a **rien à récupérer** : c'est entièrement à construire.

**Confiance :** moyenne — modèles lus directement, routeur de création de livraison non vérifié.

---

## stock-lots — lots, péremption, mouvements, FEFO

> **🚧 Statut : partiellement en cours.** Le cœur de données prédit ci-dessous comme « entièrement à
> construire » existe désormais : `Lot` (identité seule, sans quantité) et `MouvementStock` (journal
> append-only, signé, avec `emplacement`) sont posés et alimentés par le module `approvisionnement` à
> chaque réception. Un premier écran de **consultation** existe aussi (`/stock-lots/lots`,
> `lot-list`/`lot-detail`) — volontairement indépendant du découpage en lots métier (§16 n'a pas de
> « lot stock-lots » dédié) : il comble juste le trou d'usage où rien ne permettait de voir ce que la
> réception avait déjà créé. Deux écrans de plus s'y sont ajoutés depuis, demandés directement par
> l'utilisateur : `/stock-lots/livraisons` (historique des réceptions, via un nouveau document
> `Livraison` — reçu gelé, pas une deuxième source de vérité sur le stock) et `/stock-lots/inventaires`
> (comptage physique vs stock calculé, comparaison seule, sans ajustement automatique — scope réduit
> explicitement pour cette première version du lot 5). Toujours à construire : les requêtes FEFO
> elles-mêmes (rien ne trie encore
> par péremption pour choisir un lot à consommer — pas de besoin avant la vente, lot 3), les transferts
> réserve/rayon, la destruction de périmés avec PV, et la validation d'un écart d'inventaire (génère
> l'ajustement de stock, réservée à un rôle différent du compteur — §4 « séparation des tâches » — pas
> encore construite).

**Dans Totalis.** Pas de journal de mouvements de stock dédié.
`totalis-backend/app/models/pharmacie/medicamentSuppresionExpire.js` enregistre le stock
retiré/périmé (`nom, lot, datePeremption, stock, quantite_a_enlever, idUser`) — **sans champ
validateur ni motif**. `pharmacy.controller.js` (fonction « résumé opérationnel ») contient en
revanche des **requêtes d'agrégation prêtes à adapter** : ruptures (`stock<=0`), stock critique
(`0<stock<=seuil`), paliers de péremption à J-30/J-90 en dur
(`SEUIL_PEREMPTION_URGENTE=30`, `SEUIL_PEREMPTION_ALERTE=90`) avec `joursRestants`/`valeurPerte`
calculés par ligne, et une formule de rotation (bloc « résumé qualité ») :
`tauxRotation = totalConsommation / stockActuelUnites`,
`joursCouverture = stockActuelUnites / (totalConsommation / periodDays)`.

**Récupérable.** Les **requêtes d'agrégation**, pas le schéma. Le `$facet` rupture/stock-critique/
paliers-péremption (vers les lignes ~112–396 de `pharmacy.controller.js`) s'adapte directement une
fois qu'il y a une vraie collection au grain lot — changer le `$match`/`$group` pour viser les lots au
lieu des produits. La formule rotation/couverture est exactement celle de §13 — à copier telle quelle.
`medicamentSuppresionExpire.js` est un squelette correct pour le PV de destruction (§7.5), à condition
d'**ajouter** `motif` et `validateur`, absents chez Totalis — un vrai manque à ne pas reproduire.

**À ne pas porter.** Il n'existe aucune requête FEFO (rien ne trie par `datePeremption` pour choisir
quelle unité consommer — logique, un seul lot par produit chez Totalis). Aucun modèle
produit × lot × emplacement. Le cœur de données de `stock-lots` est entièrement à construire ; Totalis
n'offre que des patterns de requêtes à réutiliser une fois ce modèle en place.

**Confiance :** haute sur ce qui est absent, moyenne sur l'exhaustivité (pas de grep exhaustif de
`routers/pharmacie`).

---

## vente-caisse — POS, session de caisse, paiement

**Dans Totalis.** `totalis/src/app/modules/caisse/{dashboard-caisse, bilan, attente-caisse,
paiement/paiement-generique, paiement-effectue-caisse, affichage}` — `bilan-caisse.component.ts` est
en réalité un **rapport de facturation par période et catégorie** (Consultations/Bilans/
Hospitalisations), exporté Excel, pas un modèle de tiroir-caisse. Backend :
`totalis-backend/app/models/facture/{counters.js, typePayment.js}`.

**Récupérable.**
- `counters.js` — modèle générique `{name, seq}` de séquence incrémentale. Directement réutilisable
  pour la numérotation séquentielle inaltérable du ticket (§8.2.7) et du bon de commande.
- `typePayment.js` — moteur de type de paiement assez sophistiqué : `nature`
  (`especes/prise_en_charge/assurance`), règles de répartition par contexte
  (`BAREME/PATIENT_RIEN/ORGANISME_RIEN`), index unique partiel limitant un type
  `prise_en_charge` par société. Le *mécanisme* — une table de types de paiement qui porte sa propre
  règle de répartition plutôt que du code en dur « espèces vs tiers payant » dans le flux de vente —
  est une bonne inspiration pour le paiement mixte à *n* moyens par vente (§8.3). Garder la forme
  nature+règle, retirer les contextes hospitaliers (`urgence`/`admission`).
- `barcode.component.ts` (cf. referentiel) pour le scan/impression.

**À ne pas porter, et vrai vide à signaler.** Totalis n'a **aucun modèle de session de caisse** — pas
de fond de caisse déclaré, pas d'ouverture/fermeture, pas de tiroir par opérateur, pas d'écart à la
clôture. Ce que Totalis appelle « caisse » est de l'encaissement de factures + reporting, pas un
modèle de poste de caisse. §8.1 (session de caisse, plusieurs postes en parallèle, écart imputable à
un opérateur précis) est un besoin propre à Molecule+ avec **rien à récupérer** chez Totalis — à
budgétiser comme travail neuf, ne pas perdre de temps à le chercher ailleurs dans le backend.

**Confiance :** haute sur l'absence du modèle de session ; moyenne sur `typePayment.js` (modèle lu,
pas les effects/facade qui le consomment dans `src/store/paiement/`).

**🚧 Statut (lot 3, première tranche construite).** Relecture plus approfondie de `typePayment.js`
demandée explicitement par l'utilisateur en cours de route (le premier passage avait sous-estimé sa
complexité) : chez Totalis, le montant par type de paiement n'est **pas** un simple tableau
`{type, montant}` mais `idTypePaiements: [ObjectId]` + `isMobile`/texte libre + `manualAmountByItem`,
pensé pour une facture avec répartition assurance/CNSS par item — hospitalier, pas transposable tel
quel à un multi-tender de comptoir. **Repris** : la forme *catalogue géré en base* (`TypePaiement`
collection, pas un enum statique) et les 17 noms réels de `moyensPaiementDjibouti`
(`totalis/src/core/models/allEnum.ts`), seedés verbatim. La forme `{name, seq}` de `counters.js` est
reprise à l'identique pour la numérotation de ticket, **sans ses hooks `pre('find'/'findById'/
'findOne')`** — anti-pattern déjà signalé ailleurs dans ce document (populate/tri implicite et
silencieux). **Construit entièrement de zéro, confirmé greenfield** : le modèle `SessionCaisse`
complet (fond de caisse, ouverture/fermeture, comptage par moyen, théorique recalculé depuis les
`Vente` de la session, écart), le modèle `Vente` (lignes avec répartition FEFO sur *n* lots, *n*
paiements par vente dans notre propre forme `{typePaiement: ref, montant, montantRecu}`), la
consommation FEFO elle-même, et l'annulation/retour qui remet le stock dans le lot d'origine exact.

---

## ordonnances — dispensation & stupéfiants

**Dans Totalis.** `totalis-backend/app/models/pharmacie/ordonnance_medocs.js` —
`listMedicaments[{posologie, reference, nom, forme, duree, quantite, frequence,
voieAdministration, isReceived, lot, price, pec, priceCnss}]`, lié à `idPatient`, avec
`isIntern`/`servicepharmacy` distinguant prescription interne/externe.

**Récupérable.** La forme par ligne (posologie/durée/quantité prescrite, drapeau `isReceived` pour
suivre la délivrance partielle) correspond raisonnablement au besoin « lignes : prescrit → délivré »
de §9.1/§9.2. Le fait que `isReceived` soit **par ligne** plutôt qu'un statut global sur l'ordonnance
est le bon grain pour « délivrance partielle, la ligne reste ouverte » (§9.2).

**À ne pas porter.** Pas de traçabilité de lot au-delà d'un champ texte libre par ligne (pas de
référence à un vrai document de lot) ; pas de suivi de substitution (aucun champ enregistrant
princeps-vs-générique-délivré) ; **aucune gestion des stupéfiants** — pas de registre, pas de coffre,
pas de balance permanente nulle part dans le code audité. §9.3 (le seul module à responsabilité
pénale) n'a **aucun existant** à récupérer chez Totalis — cohérent avec le choix déjà pris dans
`metier-officine.md` de le traiter après le socle, jamais à l'approximation.

**Confiance :** moyenne — modèle lu, `routers/dossier`/`services/` non vérifiés pour une éventuelle
logique de substitution/renouvellement ailleurs.

---

## clients — crédit & tiers payant

**Dans Totalis.** `totalis-backend/app/models/facture/Assureur.js` — schéma propre : `name, code
(unique, uppercase), numeroConvention, dateDebutConvention/dateFinConvention, contactEmail,
contactTelephone, adresse, notes, enabled, order`. `totalis-backend/app/models/facture/facture-tiers.js`
— schéma volumineux et daté, avec plusieurs sous-schémas commentés et une note du code lui-même :
« SUPPRESSION DES PRE HOOKS... même logique que FactureGenerique : populate explicite dans les
routes » — l'équipe Totalis a déjà identifié le pattern `pre('find')` auto-populate (toujours présent
dans `facture.js`/`counters.js`) comme une erreur et s'en est écartée dans ce modèle plus récent.

**Récupérable.** `Assureur.js` est directement adaptable comme entité « convention tiers payant »
(§10.2) — renommer les champs, ne rien jeter. La **leçon**, pas le code : éviter les hooks Mongoose
`pre('find')` qui injectent silencieusement `.populate()`/`.sort()` sur chaque requête — implicite,
difficile à surcharger au cas par cas, et Totalis lui-même s'en est détourné dans ses modèles les plus
récents en faveur d'un `.populate()` explicite dans les handlers de route. À poser comme un interdit
dans les conventions backend de Molecule+ avant que quelqu'un copie l'ancien pattern par habitude.

**À ne pas porter.** `facture-tiers.js` tel quel — schéma accumulé avec le temps (champs morts
commentés, `isDoubleFacturation`, `idHospiObjet`, plages de dates d'hospitalisation) sans
correspondance avec le modèle clients/tiers-payant de Molecule+.

**Confiance :** haute sur `Assureur.js` et l'anti-pattern des pre-hooks ; basse sur l'existence d'un
concept de « bordereau de facturation » par lot/export (§10.2) — `dashboard-tiers.component.ts` et les
services de facturation backend n'ont pas été vérifiés pour ça.

---

## alertes — transversal

**Dans Totalis.** `totalis-backend/app/models/notifications/{patientWatcher.js,
patientNotification.js}` + une slice NgRx `totalis/src/store/notifications/notification.*`.

**Récupérable — le schéma le plus directement portable de tout l'audit.**
`patientNotification.js` stocke **un document par événement**, avec `destinataires: ObjectId[]` (qui
doit le voir) et `luPar: ObjectId[]` (qui l'a lu, sous-ensemble des destinataires) — choix
explicitement motivé (commentaire du fichier) pour éviter une ligne par (événement × destinataire).
C'est exactement le besoin de §11 : « chaque alerte porte un destinataire par rôle... un état
(nouvelle/vue/traitée/ignorée avec motif) ». À copier directement pour la collection `alertes` de
Molecule+ : `type` (enum), `message`, `destinataires[]`, `luPar[]` — étendre avec
`traitePar[]`/`ignorePar[{user, motif}]` pour couvrir la state machine complète de
`metier-officine.md`, que la version Totalis n'a pas besoin de couvrir (pas d'état « ignorée avec
motif » chez eux).

**À ne pas porter.** `patientWatcher.js` (le concept « qui suit ce patient ») — Molecule+ n'a pas
d'entité-patient à suivre ; les alertes y sont ciblées par rôle (destinataire par rôle), pas par
abonnement à une entité. Ne pas construire de table de watchers, cibler par rôle/liste calculée comme
§11 le spécifie déjà.

**Confiance :** haute — les deux modèles lus intégralement.

---

## pilotage — indicateurs

**Dans Totalis.** `totalis-backend/app/models/pharmacie/pharmacy.controller.js` — trois endpoints de
tableau de bord (« résumé opérationnel », « résumé activité », « résumé qualité »), environ 1200
lignes d'agrégation MongoDB. **La trouvaille la plus riche de tout l'audit — comme patterns, pas
comme données :**

- Paliers de péremption à seuils fixes avec `valeurPerte` par palier (stock × prix) — correspond
  presque exactement aux paliers de §7.3 (Totalis utilise 30/90, `metier-officine.md` veut
  30/90/180 — ajouter un palier suffit).
- Formule de rotation (`consommation / stock moyen`) et `joursCouverture` — littéralement
  §13 : « rotation (CA ÷ stock moyen), couverture en jours de vente ».
- Agrégation « écarts demande vs reçu » (bloc « résumé qualité ») — même forme que les besoins
  « écart d'inventaire » et « commande vs livré » de Molecule+.
- « Pertes par péremption » groupées par mois/fournisseur/produit — correspond presque exactement à
  §13 : « démarque en %, décomposée périmés/casse ». Juste repointer vers une vraie collection de
  mouvements de destruction au lieu de `medicamentSuppresionExpire`.
- Le style `$facet` multi-métrique en une seule requête est un bon modèle pour les requêtes de
  tableau de bord de Molecule+ en général — réduit les aller-retours, à garder.

**À ne pas porter.** Tout ce qui est calé sur `servicepharmacy`/ventilation par service interne
(top prescripteurs/médecins) — Molecule+ n'a pas de services internes ni de médecins prescripteurs à
classer.

**Confiance :** haute — fichier lu en quasi-totalité (≈1700 lignes sur 2793 ; la fin du bloc « résumé
qualité » après « activité agents » n'a pas été lue, mais les formules utiles ont été trouvées avant).

---

## Modules écartés (hors périmètre, confirmé — pas supposé)

`admission`, `consultations`, `dossiers`, `grossesse`, `hospitalisation`, `imageries`, `nephrologie`,
`operations`, `tuberculose`, `urgences` : confirmés par la structure de dossiers, pas par lecture
approfondie. Chacun est clinique/patient (dossiers de grossesse, dialyse, tuberculose, vaccinations,
imageries, admission, triage...) — aucun ne correspond à une officine qui vend à des clients de
passage. Cohérent avec `metier-officine.md` §15 (« dossier médical du patient — on n'est pas un
logiciel de cabinet ») et avec le cadrage de `CLAUDE.md`.

Une seule chose à regarder d'un œil plus tard, pas maintenant : `dossiers/patient-summary` et
`dossiers/global-profil` sont des mises en page génériques « profil d'entité avec historique en
onglets ». Si le module `clients` de Molecule+ veut un jour une vraie « fiche client » (historique
d'achats, crédit, statut tiers payant), c'est la *mise en page* qui vaut un coup d'œil — jamais le
contenu médical qu'elle affiche chez Totalis.
