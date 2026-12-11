# Molecule+ — le métier de l'officine en détail

> **À quoi sert ce document.** `apercu-metier.md` répond à « qu'est-ce que Molecule+ et pour qui ».
> Celui-ci répond à « comment fonctionne réellement une officine », de la commande fournisseur à
> l'encaissement, pour que le code soit écrit avec le bon modèle mental. C'est la référence métier :
> quand une règle de gestion est tranchée (ou invalidée par un pharmacien), c'est ici qu'elle se note,
> **avant** d'être codée.
>
> Document vivant — comme le reste de la doc du repo. Les règles marquées *(à confirmer)* sont des
> hypothèses de travail, pas des décisions : elles attendent une validation terrain.

## Sommaire

1. [Cadrage et échelle visée](#1-cadrage-et-échelle-visée)
2. [Vocabulaire du métier](#2-vocabulaire-du-métier)
3. [Le référentiel produit](#3-le-référentiel-produit)
4. [Les acteurs et leurs rôles](#4-les-acteurs-et-leurs-rôles)
5. [Approvisionnement : du besoin à la livraison](#5-approvisionnement--du-besoin-à-la-livraison)
6. [Le stock](#6-le-stock)
7. [Lots et péremption](#7-lots-et-péremption)
8. [La vente au comptoir](#8-la-vente-au-comptoir)
9. [Ordonnances et dispensation](#9-ordonnances-et-dispensation)
10. [Clients, crédit et tiers payant](#10-clients-crédit-et-tiers-payant)
11. [Les alertes](#11-les-alertes)
12. [Retours, avoirs et destructions](#12-retours-avoirs-et-destructions)
13. [Pilotage et indicateurs](#13-pilotage-et-indicateurs)
14. [Traçabilité et conformité](#14-traçabilité-et-conformité)
15. [Hors périmètre](#15-hors-périmètre)
16. [Découpage de livraison](#16-découpage-de-livraison)
17. [Points à confirmer avec le métier](#17-points-à-confirmer-avec-le-métier)

---

## 1. Cadrage et échelle visée

Molecule+ est le **logiciel de point de vente et de gestion de stock d'une officine** — une pharmacie
de ville qui vend directement au public. Ce n'est pas une pharmacie hospitalière : il n'y a pas de
service de soins à approvisionner, il y a des clients au comptoir et une caisse à fermer le soir.

L'échelle de référence est une **grande officine**, pas une petite pharmacie de quartier :

- **plusieurs postes de caisse** tenus simultanément aux heures de pointe ;
- une **équipe** de plusieurs personnes avec des métiers distincts (pharmaciens, préparateurs,
  caissiers, magasinier) et donc des droits distincts ;
- un **rayon** (ce qui est accessible au comptoir) **et une réserve** (le stock de profondeur), plus
  un réfrigérateur et un coffre ;
- un volume qui rend l'inventaire général annuel insuffisant : il faut de l'**inventaire tournant** ;
- un chiffre d'affaires où **1 % de démarque se voit**, donc une traçabilité sérieuse des pertes.

Ces cinq points ont des conséquences structurantes sur le modèle de données : la caisse est une
ressource identifiée (pas un singleton), le stock est localisé (pas un simple entier par produit), et
chaque mouvement porte un auteur.

Marché de lancement : **Djibouti** et la zone francophone. Locale `fr-FR`, devise **DJF** (franc
djiboutien — pas de centimes en pratique, les montants sont entiers).

## 2. Vocabulaire du métier

| Terme | Sens précis dans Molecule+ |
|---|---|
| **Produit** (ou article) | Une référence du catalogue : « Doliprane 500 mg, boîte de 16 comprimés ». |
| **DCI** | Dénomination commune internationale — la molécule (« paracétamol »). Ce qui permet de proposer un équivalent. |
| **Princeps / générique** | Le médicament d'origine vs sa copie après brevet. Même DCI, prix différents. |
| **Forme galénique** | Comprimé, gélule, sirop, suppositoire, injectable, pommade, collyre… |
| **Lot** | Un ensemble de boîtes issues d'une même fabrication, identifié par un n° de lot et **une seule date de péremption**. L'unité réelle de traçabilité. |
| **Péremption** | Date au-delà de laquelle le produit ne peut plus être vendu. Portée par le lot, jamais par le produit. |
| **Mouvement de stock** | Une entrée ou une sortie, datée, signée, rattachée à un lot et à un document. L'historique est le registre, le stock n'en est que la somme. |
| **Dispensation** | L'acte pharmaceutique de délivrer un médicament avec le conseil associé — plus qu'une vente. |
| **Substitution** | Délivrer un générique à la place du princeps prescrit (ou l'inverse). Doit être tracée. |
| **Déconditionnement** | Vendre à l'unité (3 comprimés d'une plaquette) au lieu de la boîte entière. |
| **Tiers payant** | Une assurance/mutuelle paie une part ; le client ne règle que le reste. |
| **Démarque** | Le stock perdu : périmés, casse, vol. |
| **FEFO** | *First Expired, First Out* — on sort toujours le lot qui périme le plus tôt. |
| **PMP** | Prix moyen pondéré — méthode de valorisation du stock quand les lots ont des prix d'achat différents. |

## 3. Le référentiel produit

Le catalogue est la fondation : sans fiche produit propre, ni le stock ni la vente ne tiennent.

### Ce que porte une fiche produit

**Identification**
- Nom commercial, DCI, dosage, forme galénique
- Conditionnement : « boîte de 16 », « flacon 150 ml »
- **Unité d'achat** (le carton fournisseur), **unité de stock** (la boîte), **unité de délivrance**
  (la boîte, ou le comprimé si le déconditionnement est autorisé) — les trois peuvent différer, et
  c'est la source classique d'erreurs de stock. Un facteur de conversion explicite par produit est
  obligatoire.
- Code-barres EAN du fabricant + **code interne** Molecule+. Il n'existe pas de code national de type
  CIP exploitable à Djibouti *(à confirmer)*, donc le code interne est la clé pivot et le code-barres
  n'est qu'un accélérateur de saisie.

**Classement**
- Classe thérapeutique / ATC — pour les statistiques et les équivalents
- Rayon : médicament, parapharmacie (cosmétique, hygiène), dispositif médical (tensiomètre, bandes),
  lait infantile, complément alimentaire, matériel, vétérinaire
- Groupe générique : l'ensemble des produits interchangeables entre eux

**Statut réglementaire** — c'est ce qui conditionne les blocages à la vente
- Ordonnance obligatoire : oui / non
- Liste I, liste II, **stupéfiant**, ou hors liste (vente libre)
- Renouvellement autorisé ou non

**Conservation**
- Chaîne du froid (2–8 °C) → stockage réfrigérateur, impact sur la réception et sur les retours
- À l'abri de la lumière, etc.

**Économie**
- Prix d'achat HT, coefficient, prix de vente TTC, taux de TVA
- Marge calculée, et alerte si elle devient négative

**Gestion**
- Stock minimum (seuil d'alerte), stock maximum, quantité de réassort
- Fournisseur préféré + délai de livraison moyen
- Produit « indispensable » : un drapeau qui fait monter la criticité de la rupture (un
  antihypertenseur en rupture n'est pas un vernis à ongles en rupture)

### Règle importante

Le prix et les seuils vivent sur le **produit**. La quantité et la péremption vivent sur le **lot**.
Ne jamais stocker une quantité sur la fiche produit : elle devient fausse au premier mouvement
concurrent.

## 4. Les acteurs et leurs rôles

### Les métiers de l'officine

| Rôle | Ce qu'il fait au quotidien |
|---|---|
| **Pharmacien titulaire** | Propriétaire responsable. Décide les prix, valide les écarts d'inventaire et les destructions, paramètre le logiciel. Responsable légal des stupéfiants. |
| **Pharmacien adjoint** | L'acte pharmaceutique : dispensation, contrôle d'ordonnance, stupéfiants, conseil. Valide ce qui engage la santé, pas ce qui engage l'argent. |
| **Préparateur** | Vend et dispense sous la responsabilité d'un pharmacien, réceptionne, range, participe à l'inventaire. |
| **Caissier / vendeur** | Comptoir uniquement : vente libre et encaissement. Ne touche ni les prix ni le stock. |
| **Magasinier** | Réception, rangement, réserve, inventaire. Ne vend pas. |
| **Gestionnaire / acheteur** | Fournisseurs, commandes, négociation, prix d'achat. |
| **Comptable** | Lecture des flux financiers, tiers payant, exports. Aucune action sur le stock. |
| **Administrateur** | Technique : comptes, rôles, paramètres. Aucun acte métier. |

### Matrice de droits cible

| Domaine | Titulaire | Adjoint | Préparateur | Caissier | Magasinier | Gestionnaire | Comptable | Admin |
|---|---|---|---|---|---|---|---|---|
| Vente libre | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Dispensation sur ordonnance | ✅ | ✅ | ✅ | — | — | — | — | — |
| Stupéfiants | ✅ | ✅ | — | — | — | — | — | — |
| Remise exceptionnelle | ✅ | plafonnée | — | — | — | — | — | — |
| Annulation après encaissement | ✅ | ✅ | — | — | — | — | — | — |
| Fermeture de caisse | ✅ | ✅ | ✅ | sa session | — | — | — | — |
| Réception de livraison | ✅ | ✅ | ✅ | — | ✅ | ✅ | — | — |
| Saisie / modification des prix | ✅ | — | — | — | — | ✅ | — | — |
| Comptage d'inventaire | ✅ | ✅ | ✅ | — | ✅ | — | — | — |
| **Validation** d'un écart d'inventaire | ✅ | ✅ | — | — | — | — | — | — |
| Destruction de périmés | ✅ | ✅ | — | — | — | — | — | — |
| Commandes fournisseur | ✅ | — | — | — | — | ✅ | — | — |
| Statistiques et marges | ✅ | lecture | — | — | — | ✅ | ✅ | — |
| Comptes et rôles | ✅ | — | — | — | — | — | — | ✅ |

### Deux principes à ne pas perdre

**Séparation des tâches.** Celui qui compte l'inventaire ne valide pas son propre écart ; celui qui
vend n'annule pas sa propre vente. C'est la seule protection réelle contre la démarque interne, et
elle doit être dans le code, pas dans la note de service.

**Le contournement est tracé, pas interdit.** Un pharmacien peut avoir besoin de passer outre une
règle (délivrer sans ordonnance en urgence, forcer un lot). Le logiciel doit le permettre **à qui en a
le droit, avec un motif obligatoire, et en laissant une trace** — sinon l'équipe contourne le logiciel
lui-même, ce qui est pire.

### État du code

Côté frontend, la matrice ci-dessus est encodée : `core/structure/role.ts` (enum `Role`, les 8 rôles)
et `core/structure/module-access.ts` (`MODULE_ACCESS`, la table écriture/lecture/destinataire par
module) sont la traduction directe de ce tableau en **liste de rôles en dur avec une matrice de
permissions en code** — l'arbitrage le plus simple pour une officine unique, pas une usine à gaz.
Pattern repris de l'enum `Permission` + guard déclaratif de Totalis, voir
[`reuse-totalis.md`](reuse-totalis.md#admin--comptes-rôles-permissions).

Côté backend (`molecule-plus-back`), un compte peut maintenant être créé/modifié/désactivé via
`/api/users` (module admin, lot transversal) — `app/models/user.js` lui-même n'a pas changé de forme
(toujours `roles: [String]`), mais il n'est plus seulement créé par le script de seed. Chaque
création/modification de compte écrit une entrée `AuditLog` (`before`/`after`/`changedFields`) —
voir [`reuse-totalis.md`](reuse-totalis.md#admin--comptes-rôles-permissions) pour le schéma repris de
Totalis.

Côté backend toujours, la vérification serveur de `MODULE_ACCESS` est désormais **générique** :
`molecule-plus-back/app/structure/module-access.js` reflète la même table que le frontend, et
`middleware/requireModuleAccess(module, niveau)` la consulte — une route déclare `(module, niveau)`
plutôt que de recopier une liste de rôles. Avant, `referentiel` et `admin` avaient chacun leur propre
`requireRoles("TITULAIRE", ...)` en dur, ce qui aurait rendu facile d'oublier le contrôle sur un
nouveau module (un appel HTTP direct aurait alors contourné le guard côté client,
`core/guard/module-access.guard.ts`, qui reste de l'UX, pas la sécurité). Toujours manquant : un
garde-fou contre l'auto-verrouillage (un Titulaire qui se retire son propre rôle) — à traiter si le
besoin se présente.

## 5. Approvisionnement : du besoin à la livraison

C'est le début de la chaîne : rien ne peut être vendu qui ne soit d'abord entré en stock
correctement.

### 5.1 Les fournisseurs

- **Grossiste-répartiteur** : l'essentiel du réassort, livraisons fréquentes, large catalogue.
- **Importateur / laboratoire en direct** : volumes plus gros, délais plus longs, meilleur prix.
  À Djibouti, la quasi-totalité des médicaments est importée — les délais sont longs et irréguliers,
  ce qui rend le stock de sécurité plus critique qu'en France.

Fiche fournisseur : raison sociale, contact, délai de livraison moyen, conditions de paiement, remises
négociées, catalogue et prix d'achat par produit.

### 5.2 Détecter le besoin

Trois chemins, à supporter tous les trois :

1. **Manuel** — le pharmacien sait qu'il faut commander.
2. **Sur seuil** — le stock passe sous le stock minimum, le produit entre dans une liste de réassort.
   ✅ implémenté : `/approvisionnement/reassort`.
3. **Proposition calculée** — à partir des ventes moyennes, du délai fournisseur et d'un stock de
   sécurité. Bloqué tant que la vente n'existe pas (lot 3) :

   ```
   quantité proposée ≈ (vente moyenne/jour × (délai fournisseur + couverture souhaitée))
                        − stock disponible − quantité déjà commandée non livrée
   ```

   Le `− quantité déjà commandée` est essentiel : c'est l'oubli classique qui fait commander deux fois.

### 5.3 La commande fournisseur

Un **bon de commande** : fournisseur, lignes (produit, quantité, prix d'achat convenu), date,
auteur, date de livraison attendue.

Statuts : `brouillon` → `envoyée` → `partiellement livrée` → `livrée` → `soldée`, plus `annulée`.
La distinction *livrée* / *soldée* compte : une commande peut être close avec un reliquat
abandonné (le fournisseur ne livrera jamais le reste), et il faut pouvoir le dire explicitement
sinon la liste des commandes ouvertes se pollue indéfiniment.

### 5.4 La réception — le moment critique

Le fournisseur livre avec un **bon de livraison** (BL) et une facture. La réception est l'étape où
l'information entre dans le système ; une erreur ici se propage partout.

**Contrôles à faire, dans cet ordre :**

1. **Conformité du colis** — chaîne du froid respectée ? Si un produit réfrigéré est arrivé chaud,
   il est refusé en bloc, pas rangé. ✅ implémenté (refus du lot précis, pas de toute la réception).
2. **Quantité** reçue vs commandée → l'écart devient un **reliquat** (attendu plus tard) ou une
   **annulation de ligne**.
3. **État** — casse, emballage ouvert → refus de la ligne ou litige. ✅ implémenté (refus de lot, pas
   encore de litige/avoir formel — voir `docs/reuse-totalis.md`).
4. **Péremption acceptable** — refuser un lot qui périme trop tôt pour être écoulé. ✅ tranché et
   implémenté : refus si la péremption est à moins de 6 mois (180 jours), alerte entre 6 et 12 mois
   (365 jours) — avec contournement explicite et tracé (AuditLog) si le pharmacien l'accepte quand
   même, jamais un blocage sans recours (§4, « le contournement est tracé, pas interdit »).

**Saisie obligatoire par ligne reçue :** produit, quantité, **n° de lot**, **date de péremption**,
prix d'achat réel.

> Une même ligne de commande peut arriver en **plusieurs lots** (30 boîtes : 20 du lot A, 10 du lot B,
> péremptions différentes). Le modèle doit donc être `ligne de réception → n sous-lignes de lot`,
> jamais un lot unique par ligne. C'est la contrainte de modélisation la plus facile à rater au départ
> et la plus coûteuse à rattraper.

**Un lot sans n° ni péremption ne doit pas pouvoir entrer en stock** pour un médicament. Pour la
parapharmacie, la péremption peut être facultative *(à confirmer par rayon)*.

### 5.5 Conséquences de la réception

- **Mouvements d'entrée** générés, un par lot.
- **Emplacement** affecté : rayon, réserve, réfrigérateur, coffre (stupéfiants).
- **Valorisation** : si le prix d'achat du nouveau lot diffère, le PMP du produit est recalculé.
  Méthode retenue : **PMP**, parce que les lots se mélangent physiquement en rayon et qu'un suivi
  FIFO comptable strict serait fictif. Le prix de vente n'est pas recalculé automatiquement — une
  hausse d'achat doit être une décision, donc elle déclenche une alerte de marge, pas une mise à jour
  silencieuse.
- **Litige fournisseur** éventuel : écart tracé, avoir attendu.

## 6. Le stock

### 6.1 L'unité de gestion

Le stock n'est pas « une quantité par produit ». C'est une quantité par **produit × lot ×
emplacement**. Le stock d'un produit est une agrégation, jamais une donnée stockée telle quelle.

Trois notions à ne pas confondre :

- **Stock physique** — ce qu'il y a sur l'étagère.
- **Stock théorique** — ce que dit le système.
- **Stock disponible à la vente** — le théorique moins ce qui est bloqué (lots périmés, rappelés, en
  quarantaine) et moins ce qui est réservé (ventes en attente).

C'est le troisième qu'il faut afficher au comptoir. Afficher le théorique fait promettre au client un
produit qu'on ne peut pas lui vendre.

### 6.2 Le journal des mouvements

**Le journal est la source de vérité ; le stock est sa somme.** Un mouvement n'est jamais modifié ni
supprimé : une erreur se corrige par un mouvement inverse motivé.

Types de mouvements :

| Type | Sens | Origine |
|---|---|---|
| Réception | + | Livraison fournisseur |
| Vente | − | Ticket de caisse |
| Retour client | + | Avoir client |
| Retour fournisseur | − | Litige, périmés repris |
| Transfert | ± | Réserve → rayon |
| Ajustement d'inventaire | ± | Écart validé |
| Destruction | − | Périmés, casse |
| Consommation interne | − | Usage à l'officine |
| Don / échantillon | ± | Hors vente |

Chaque mouvement porte : produit, lot, quantité signée, date, **utilisateur**, document de référence,
et un **motif obligatoire** pour tout ce qui n'est pas vente ou réception.

### 6.3 Transferts réserve → rayon

Dans une grande officine, le rangement est un acte de gestion : un produit en réserve n'est pas
vendable tant qu'il n'est pas monté en rayon. Le transfert est donc un mouvement à part entière, et
le comptoir doit voir « 2 en rayon, 40 en réserve » plutôt qu'un « 42 » qui envoie le vendeur
chercher dans le vide.

### 6.4 L'inventaire

- **Tournant** : un rayon à la fois, en continu — le mode normal dans une grande officine.
- **Général** : tout, à l'arrêt, une fois l'an.

Déroulé : génération d'une feuille de comptage → saisie du compté par lot → calcul des écarts →
**validation par un rôle habilité, différent du compteur** → mouvements d'ajustement.

Un écart au-delà d'un seuil (en valeur ou en %) doit remonter en alerte plutôt que d'être avalé
silencieusement : c'est souvent le premier signe d'un vol ou d'une erreur de réception répétée.

## 7. Lots et péremption

C'est le cœur du métier pharmaceutique, et ce qui distingue ce logiciel d'une caisse de supérette.

### 7.1 Pourquoi le lot est obligatoire

Un laboratoire peut rappeler un lot précis (défaut de fabrication, contamination). L'officine doit
alors pouvoir répondre à deux questions, vite :

1. **Qu'est-ce qu'il me reste de ce lot ?** → blocage immédiat et retour fournisseur.
2. **À qui l'ai-je vendu ?** → rappel des clients identifiés.

La deuxième question n'est répondable que si **chaque ligne de vente mémorise le lot délivré**. Ce
n'est pas une donnée de confort, c'est l'exigence qui structure tout le modèle de stock : ne jamais
vendre « un produit », toujours vendre « un lot d'un produit ».

### 7.2 FEFO — la règle de sortie

On sort **le lot qui périme le plus tôt**, pas le plus ancien reçu. À la vente, le lot est donc
affecté automatiquement par péremption croissante parmi les lots disponibles à l'emplacement de vente.

Le vendeur peut **surcharger** ce choix (le lot en rayon n'est pas celui que le système choisit), avec
trace de la surcharge. L'automatisme couvre 95 % des cas ; le reste ne doit pas bloquer le comptoir.

### 7.3 Les paliers de péremption

| Palier | Statut | Action attendue |
|---|---|---|
| J‑180 | Surveillé | Apparaît dans la liste de péremption. Ne plus commander ce produit. |
| J‑90 | À écouler | Mise en avant, promotion, ou demande de reprise au fournisseur (beaucoup acceptent la reprise jusqu'à 3 mois avant péremption *(à confirmer)*). |
| J‑30 | À retirer | Sortie du rayon, mise en quarantaine physique et logique. |
| J0 | **Périmé** | Vente **interdite**, blocage dur. |

### 7.4 Statuts de lot

`actif` → `quarantaine` → `périmé` / `bloqué` (rappel sanitaire) → `détruit` ou `retourné`.

**Le blocage d'un lot périmé ou rappelé est dur : personne ne peut le lever, pas même le titulaire.**
C'est la seule règle du logiciel sans échappatoire. Vendre un médicament périmé engage la santé du
client et la responsabilité pénale du pharmacien ; aucun gain d'ergonomie ne vaut ce risque.

### 7.5 Destruction des périmés

Un périmé n'est pas « sorti du stock », il est **détruit avec procès-verbal** : produit, lot,
quantité, valeur, motif, date, opérateur, validateur. Le PV est archivé et la valeur détruite alimente
l'indicateur de démarque — c'est ce qui permet de voir qu'un produit est systématiquement surcommandé.
Totalis a un modèle de retrait proche (`medicamentSuppresionExpire.js`) mais **sans** `motif` ni
`validateur` — un manque réel à ne pas reproduire, voir
[`reuse-totalis.md`](reuse-totalis.md#stock-lots--lots-péremption-mouvements-fefo).

## 8. La vente au comptoir

Le cœur du produit. Tout le reste existe pour que cet écran soit rapide et juste.

**Cet écran a d'abord été maquetté, avant que le module `vente-caisse` ci-dessous ne soit codé** —
trois pistes proposées, la piste « scan d'abord » retenue et déroulée en 7 états (repos, contrôle
bloquant, levée, encaissement espèces, paiement mixte non soldé, ventes en attente, clôture). Voir
[`maquettes-vente.md`](maquettes-vente.md) : les décisions d'interface y sont tranchées, et les
questions métier qu'elles ont fait remonter sont en §17 (entrées 20 à 22). **Réconcilié avec
l'implémentation réelle pour le comptoir** (`vente-comptoir`, voir `CLAUDE.md` § dédiée pour les
écarts assumés — notamment pas de réservation de stock pour une vente en attente, question toujours
ouverte ci-dessous). **L'état 7 (clôture) n'a pas été repris** : `session-detail` garde son
rapprochement théorique/compté existant, sans le reskin ni la liste fermée de motifs d'écart.

### 8.1 La session de caisse

Une vente appartient toujours à une **session** : un poste de caisse, un opérateur, une ouverture, une
fermeture.

- **Ouverture** : fond de caisse déclaré.
- **Pendant** : ventes, encaissements, éventuels prélèvements/apports motivés.
- **Fermeture** : comptage physique par moyen de paiement → comparaison au théorique → **écart**
  justifié si au-delà d'une tolérance.

Plusieurs sessions sont ouvertes en parallèle sur plusieurs postes ; l'écart doit être imputable à un
opérateur précis, ce qui est impossible avec une caisse unique partagée. Une session non fermée en fin
de journée est une alerte.

**Vide confirmé côté Totalis** : son module « caisse » est de l'encaissement de factures + reporting,
pas un modèle de poste de caisse — aucun fond de caisse, ouverture/fermeture ou écart par opérateur à
récupérer. À construire entièrement, voir
[`reuse-totalis.md`](reuse-totalis.md#vente-caisse--pos-session-de-caisse-paiement).

### 8.2 Le déroulé d'une vente

1. **(Optionnel) identifier le client** — obligatoire si crédit, tiers payant ou ordonnance.
2. **Ajouter les produits** : scan du code-barres, ou recherche par nom commercial / **DCI** / début de
   nom. La recherche par DCI est indispensable : le client demande souvent la molécule ou arrive avec
   une ordonnance en DCI.
3. Pour chaque ligne, le système affiche **stock disponible, emplacement, prix**, et **affecte le lot
   en FEFO**.
4. **Contrôles** : produit à ordonnance obligatoire sans ordonnance saisie → blocage (levable par un
   pharmacien, avec motif tracé) ; lot périmé/bloqué → blocage dur ; stock insuffisant → proposition
   d'un **équivalent générique** du même groupe.
5. **Remise** éventuelle, dans la limite du droit de l'opérateur.
6. **Paiement**, éventuellement **mixte** (une part espèces, une part mobile money) — le mixte est la
   norme, pas l'exception, et le modèle doit porter *n* paiements par vente dès le départ.
7. **Ticket** imprimé, numérotation séquentielle inaltérable.

### 8.3 Moyens de paiement

✅ **Tranché et construit (lot 3)** : un vrai **catalogue géré en base** (`TypePaiement` :
`nom`/`code`/`enabled`/`ordre`), pas une liste codée en dur — seedé avec `especes` + les 17 moyens
réels de Djibouti repris verbatim de `totalis/src/core/models/allEnum.ts`
(`moyensPaiementDjibouti` : BCIMR Connect, BRED Mobile, BOA Mobile App, Exim Pay, Saba Pay, CAC Pay,
E-Dahab, Zaad, Waafi, D-Money, Salaam Wallet, Visa, Mastercard, PayPal, WorldRemit, Dahabshiil,
MoneyGram). Espèces avec calcul du rendu (`montantRecu`, affichage seulement, n'affecte pas la
comptabilité). **Paiement mixte** porté dès le départ (`Vente.paiements[]`, *n* lignes par vente) —
forme propre à Molecule+, volontairement différente du modèle Totalis (`idTypePaiements[]` +
répartition assurance/CNSS par item, pensé pour la facturation hospitalière, hors sujet ici). Tiers
payant reste lot 7. Détail : [`reuse-totalis.md`](reuse-totalis.md#vente-caisse--pos-session-de-caisse-paiement).

### 8.4 Cas particuliers à prévoir dès la conception

- **Vente en attente** : ❌ reportée (lot 3 ne construit pas de panier réservé avec expiration — décidé
  avec l'utilisateur, à reprendre si le besoin se confirme).
- **Déconditionnement** : ❌ reporté (lot 3). L'utilisateur anticipe qu'un futur champ de paramétrage
  par produit (« déconditionnement activé ») sera nécessaire avant de construire ce cas — voir §17
  point 6.
- **Annulation** : ✅ construite (lot 3) — après encaissement, **retour/avoir** (`Vente.annuler`, rôles
  Titulaire/Adjoint seulement, motif obligatoire) qui remet la quantité **dans le lot d'origine** via
  un mouvement `retour_client` référencé sur les mêmes sous-lignes de lot que la vente — jamais un lot
  quelconque.
- **Conseil sans vente** : fréquent au comptoir, hors périmètre logiciel.

**Garde-fous de conformité minimaux, construits par anticipation du lot 6 (§9)** : un produit
`listeReglementaire === 'stupefiant'` est bloqué **en dur, sans contournement possible** ; un produit
`ordonnanceObligatoire === true` est bloqué sauf pour un rôle habilité à la dispensation
(Titulaire/Adjoint/Préparateur), qui doit alors saisir un motif obligatoire (contournement tracé, pas
interdit — même principe que la péremption courte en réception, §5.4). Ce ne sont que des palliatifs
en attendant la vraie capture d'ordonnance du lot 6, pas une implémentation de la dispensation
elle-même.

## 9. Ordonnances et dispensation

Une vente sur ordonnance n'est pas une vente avec un papier agrafé : c'est un acte pharmaceutique.

### 9.1 Ce qu'on enregistre

- **Prescripteur** : nom, spécialité, établissement, numéro d'ordre si disponible.
- **Patient** : nom, âge (et poids si pédiatrie — les posologies en dépendent).
- **Ordonnance** : date, durée de traitement, nombre de renouvellements autorisés.
- **Lignes** : produit prescrit, posologie, durée, quantité prescrite → **produit réellement délivré**
  (qui diffère en cas de substitution) et quantité délivrée.

### 9.2 Règles de délivrance

- **Délivrance partielle** : s'il manque du stock, on délivre ce qu'on a et la ligne reste ouverte,
  avec un reste à délivrer. Le client revient : on reprend l'ordonnance là où elle en était.
- **Substitution** : remplacer le princeps par un générique du même groupe. Tracée (qui, pourquoi),
  parce que c'est un acte engageant.
- **Une délivrance est adossée soit à une ordonnance, soit à un motif — jamais aux deux.** Au
  comptoir, un produit à ordonnance obligatoire a deux sorties légitimes : rattacher l'ordonnance
  enregistrée (dispensation normale, rien à justifier), ou invoquer un motif de contournement
  parmi une liste fermée (« ordonnance présentée mais non saisie », typiquement). Seul le second
  cas remonte en alerte au titulaire (§11 #15). Confondre les deux — ce que faisait le logiciel
  avant que la vente sache référencer une ordonnance — noie le vrai contournement dans le bruit
  des dispensations régulières, et c'est la meilleure façon de rendre l'alerte inutile.
- **Délivrer n'est pas encaisser.** Imputer une vente sur une ordonnance exige un rôle habilité à
  la dispensation, même quand le produit lui-même n'impose pas d'ordonnance : un caissier peut
  encaisser, pas décider qu'une ligne d'ordonnance est servie.
- **Renouvellement** : compteur de délivrances et date de la dernière, pour refuser un renouvellement
  trop précoce ou épuisé.

### 9.3 Les stupéfiants

Le régime le plus strict, et celui qui justifie à lui seul une gestion fine des rôles :

- ordonnance sécurisée obligatoire, durée de délivrance limitée, **pas de renouvellement** ;
- **registre spécial** des entrées et sorties, avec balance permanente ;
- stockage en **coffre**, accès limité aux pharmaciens ;
- inventaire périodique obligatoire du registre ;
- tout mouvement non justifié est une alerte de criticité maximale.

Les modalités légales exactes applicables à Djibouti sont *à confirmer* avant de coder ce module —
c'est le seul où une erreur d'implémentation a des conséquences pénales pour l'utilisateur. À traiter
après le socle, jamais à l'approximation. Confirmé par l'audit de Totalis : aucun registre, coffre ou
balance permanente n'existe nulle part dans son code — ce module est entièrement greenfield, voir
[`reuse-totalis.md`](reuse-totalis.md#ordonnances--dispensation--stupéfiants).

## 10. Clients, crédit et tiers payant

### 10.1 Trois natures de client

1. **Comptant anonyme** — la majorité des passages. Aucune saisie, la vente ne doit pas ralentir.
2. **Client identifié** — historique d'achats, utile pour le suivi d'un traitement chronique et pour
   un rappel de lot.
3. **Client à compte** — entreprises, familles, habitués : achètent à crédit et règlent
   périodiquement. Plafond d'encours, suivi des règlements, relances. Une vente qui ferait dépasser le
   plafond déclenche une alerte et requiert une autorisation.

### 10.2 Tiers payant

Une assurance, une mutuelle ou un employeur conventionné prend en charge une part de l'achat.

- Convention : taux de prise en charge, plafond, liste de produits couverts ou exclus.
- À la vente : le système calcule part assurance / part client, le client ne paie que sa part.
- Périodiquement : **bordereau de facturation** par organisme, envoi, suivi des règlements et des
  **rejets** (lignes refusées à relancer ou à passer en perte).

L'encours tiers payant est de la trésorerie immobilisée : c'est un indicateur de pilotage, pas un
détail administratif. Les organismes réellement présents à Djibouti (CNSS, assurances privées,
conventions d'entreprise) sont *à confirmer*.

## 11. Les alertes

Le logiciel doit dire au pharmacien ce qui exige son attention. Une alerte sans destinataire ni action
attendue est du bruit — et une liste d'alertes qu'on n'arrive plus à vider finit ignorée en bloc.

| # | Alerte | Déclencheur | Destinataire | Criticité |
|---|---|---|---|---|
| 1 | Rupture | Stock disponible = 0 | Gestionnaire | Haute (**critique** si produit indispensable) |
| 2 | Sous le seuil | Stock < stock mini | Gestionnaire | Moyenne |
| 3 | Péremption proche | Paliers J‑180 / J‑90 / J‑30 | Préparateur, Titulaire | Croissante |
| 4 | Lot périmé en stock | Péremption dépassée, quantité > 0 | Titulaire | Haute |
| 5 | **Lot rappelé** | Saisie d'un rappel sanitaire | Titulaire, tous les postes (adjoint, préparateur, caissier, magasinier) | **Critique** |
| 6 | Dormant / surstock | Aucune vente depuis N jours, ou stock > stock maxi | Gestionnaire | Basse |
| 7 | Écart d'inventaire | Écart > seuil (valeur ou %) | Titulaire | Haute |
| 8 | Écart de caisse | Écart de fermeture > tolérance | Titulaire | Haute |
| 9 | Session de caisse non fermée | Session ouverte après l'heure de fermeture | Titulaire | Moyenne |
| 10 | Marge négative | Prix de vente < PMP | Gestionnaire, Titulaire | Haute |
| 11 | Fiche incomplète | Produit sans prix, sans code-barres, sans seuil | Gestionnaire | Basse |
| 12 | Commande en retard | Date de livraison attendue dépassée | Gestionnaire | Moyenne |
| 13 | Mouvement stupéfiant injustifié | Balance du registre ≠ stock physique | Titulaire | **Critique** |
| 14 | Crédit client dépassé | Encours > plafond | Titulaire | Moyenne |
| 15 | Contournement d'une règle | Délivrance sans ordonnance, lot forcé, remise hors barème | Titulaire | Haute (audit) |

Trois exigences de conception : chaque alerte porte un **destinataire par rôle** (pas un
« tout le monde »), une **action attendue** explicite, et un état (nouvelle / vue / traitée / ignorée
avec motif). Les canaux au-delà de l'affichage in-app (SMS, mail) viendront plus tard.

### 11.1 Un cinquième état : « rentrée dans l'ordre »

Les quatre états ci-dessus supposent tous qu'un humain agit. Or la plupart de ces alertes
décrivent une **condition**, pas un événement : une rupture cesse d'exister quand la commande
arrive, un lot proche de la péremption cesse d'inquiéter quand il est écoulé, une commande en
retard cesse de l'être quand elle est livrée. Sans un état pour ça, chacune de ces alertes
resterait à vider à la main, et l'avertissement en tête de ce § se réaliserait tout seul :
« une liste d'alertes qu'on n'arrive plus à vider finit ignorée en bloc ».

D'où un cinquième état, **rentrée dans l'ordre** : la condition n'est plus constatée, personne
n'a eu à agir. Volontairement distinct de *traitée* — confondre les deux ferait porter à un
opérateur un geste qu'il n'a pas fait, et le journal mentirait.

**Toutes les alertes ne sont pas concernées.** Celles qui décrivent un *épisode passé* ne
rentrent jamais dans l'ordre d'elles-mêmes, parce que le fait a eu lieu : un écart
d'inventaire (#7), un écart de caisse (#8), un contournement de règle (#15). Seul un humain les
ferme. Corollaire important : **relever un seuil ne supprime pas une alerte déjà reçue** — ce qui
a été constaté reste constaté, seule la détection à venir utilise la nouvelle valeur.

### 11.2 Les seuils sont des réglages d'officine, pas des constantes

Quatre déclencheurs du tableau ci-dessus ne sont pas des faits binaires mais des jugements, et
ce jugement appartient au titulaire, pas au logiciel :

| Réglage | Sert à | Défaut |
|---|---|---|
| Écart d'inventaire toléré (unités) | #7 — « écart > seuil » | 0 (tout écart signalé) |
| Écart de caisse toléré (montant) | #8 — « écart > tolérance » | 0 (tout écart signalé) |
| Heure de fermeture | #9 — « après l'heure de fermeture » | vide (approximé par « ouverte un autre jour ») |
| Jours sans vente | #6 — « aucune vente depuis N jours » | 90 |

Chaque défaut reproduit le comportement d'avant l'existence du réglage : ne rien toucher ne
change rien. Le seuil d'inventaire s'applique **ligne par ligne**, pas à la somme des écarts —
deux écarts opposés de 50 ne doivent pas s'annuler en « aucun écart ».

Les **paliers de péremption** (#3 : J‑180 / J‑90 / J‑30) restent volontairement hors de ce
paramétrage : ce sont aussi ceux des badges affichés sur les lots (§7.3), et les rendre
réglables d'un seul côté ferait diverger les deux affichages.

### 11.3 « Stock disponible » n'est pas « stock physique »

Le déclencheur de l'alerte #1 dit **« stock disponible = 0 »**, et ce mot compte. Un lot bloqué
par un rappel sanitaire (#5) ou un lot périmé (#4) occupe toujours une étagère : ses unités
existent, mais aucune ne peut servir un client. Les deux chiffres divergent donc, et chaque
question doit prendre le bon :

| Question | Chiffre |
|---|---|
| Suis-je en rupture (#1) ? Sous mon seuil (#2) ? Que commander (§5.2) ? | **disponible** — lots vendables seulement |
| Ai-je trop de stock (#6 surstock) ? Ce stock dort-il (#6 dormant) ? | **physique** — un carton bloqué coûte quand même de la place et de la trésorerie |

Conséquence voulue : un produit dont tout le stock est bloqué est **en rupture et en surstock en
même temps**, et les deux alertes sont justes. Le message de rupture dit alors combien d'unités
sont présentes mais invendables — « stock à 0 » devant des cartons pleins ferait douter du
logiciel plutôt que du stock.

Deuxième règle, du même ordre : **un rappel sanitaire ne fait pas « rentrer dans l'ordre » une
alerte de péremption** sur le même lot. La condition n'a pas disparu, elle a empiré. L'alerte
reste donc ouverte, et son action attendue cesse de conseiller d'écouler le lot — ce qui serait
exactement le geste à ne pas faire.

### 11.4 État de couverture

**13 des 15 types sont détectés.** Les deux absents n'attendent pas un réglage mais une
collection qui n'existe pas encore, et les modéliser depuis le point de vue d'une alerte serait
prendre le problème à l'envers :

- **#13 mouvement stupéfiant injustifié** — attend le registre des stupéfiants (§9.3).
- **#14 crédit client dépassé** — attend un modèle client avec son plafond (§10).

Deux des trois formes de contournement citées en #15 (lot forcé hors FEFO, remise hors barème)
ne sont pas détectables non plus, mais pour une raison inverse : ni l'une ni l'autre n'est
possible dans l'écran de vente actuel, il n'y a donc rien à surveiller. La troisième forme — la
délivrance sans ordonnance — est tracée ligne par ligne sur le ticket (§4, « le contournement
est tracé, pas interdit »), et c'est elle qui alimente l'alerte.

Totalis a un schéma de notification directement récupérable pour cette collection (un document par
événement, `destinataires[]` + `luPar[]`) — à étendre avec `traitePar[]`/`ignorePar[{user, motif}]`
pour couvrir la state machine complète ci-dessus, voir
[`reuse-totalis.md`](reuse-totalis.md#alertes--transversal).

## 12. Retours, avoirs et destructions

- **Retour client** : un médicament sorti de l'officine est en principe **non revendable** — la chaîne
  de conservation n'est plus garantie. Politique par défaut : remboursement ou avoir, puis
  **destruction**, pas remise en stock. La parapharmacie scellée peut suivre une autre règle.
  *(à confirmer avec le titulaire — c'est une décision de politique commerciale autant que sanitaire.)*
- **Retour fournisseur** : périmés repris, erreur de livraison, lot rappelé. Génère un mouvement de
  sortie et un **avoir fournisseur** attendu, qu'il faut pointer contre les factures.
- **Avoir client** : utilisable sur un achat ultérieur, à suivre comme un moyen de paiement.
- **Casse** : mouvement de destruction avec motif, alimente la démarque.

## 13. Pilotage et indicateurs

Ce que le titulaire d'une grande officine regarde :

**Activité** — CA du jour / mois, nombre de tickets, panier moyen, CA par heure (pour le planning),
CA par opérateur.

**Rentabilité** — marge brute en valeur et en %, marge par rayon, top et flop produits.

**Stock** — valeur totale du stock (c'est le premier poste de trésorerie immobilisée), **rotation**
(CA ÷ stock moyen), **couverture** en jours de vente, taux de rupture, valeur du stock périmant dans
les 90 jours.

**Pertes** — démarque en % du CA, décomposée périmés / casse / inconnue.

**Trésorerie** — encours tiers payant, encours crédit client, ancienneté de ces encours.

**Qualité de service** — taux de rupture sur produits indispensables, taux de substitution.

Deux indicateurs méritent d'être affichés ensemble : **rotation** et **valeur du stock périmant à 90
jours**. C'est le couple qui révèle le vrai problème d'une officine — du stock acheté trop tôt, trop
gros, et qui va finir détruit.

Les formules de rotation/couverture et les paliers de péremption avec valeur perdue existent déjà,
testés en prod, dans les agrégations Mongo de Totalis — à copier, voir
[`reuse-totalis.md`](reuse-totalis.md#pilotage--indicateurs).

## 14. Traçabilité et conformité

**Journal d'audit** sur les actions sensibles : changement de prix, annulation de vente, ajustement de
stock, levée de blocage, remise hors barème, suppression, modification de rôle. Pour chacune :
utilisateur, horodatage, valeur avant / après, motif. **Non modifiable, non supprimable.** Démarré
avec le module `admin` : `molecule-plus-back/app/models/auditLog.js` (schéma repris de Totalis, voir
[`reuse-totalis.md`](reuse-totalis.md#admin--comptes-rôles-permissions)) trace aujourd'hui la création
et la modification d'un compte (dont « modification de rôle », explicitement citée ci-dessus) —
les autres actions sensibles de la liste (prix, vente, stock...) devront écrire dans la même
collection quand leurs modules respectifs existeront. Pas encore d'écran de consultation du journal,
ni de champ « motif » distinct des `changedFields`.

**Registre des stupéfiants** : voir §9.3.

**Rappels de lot** : la procédure complète doit être outillée — saisie du lot rappelé → blocage
immédiat et global → inventaire du restant → liste des clients identifiés concernés → retour
fournisseur → clôture du rappel.

**Archivage** : durée de conservation des ordonnances, registres et tickets à déterminer selon la
réglementation djiboutienne *(à confirmer)*.

## 15. Hors périmètre

Dire ce que le logiciel ne fait pas évite autant de dérive que dire ce qu'il fait :

- **comptabilité générale** — Molecule+ produit les flux et les exports, il ne tient pas les comptes ;
- **dossier médical du patient** — on n'est pas un logiciel de cabinet ;
- **préparations magistrales** complexes (fabrication à l'officine) — à évaluer plus tard ;
- **ordonnance électronique** — n'existe pas sur le marché visé ;
- **vente en ligne / click & collect** ;
- **paie et RH** de l'équipe ;
- **pharmacie hospitalière** — c'est le métier de Totalis, pas celui-ci.

## 16. Découpage de livraison

L'ordre n'est pas négociable à cause des dépendances de données : on ne peut pas vendre sans stock, ni
avoir du stock sans réception.

| Lot | Contenu | État |
|---|---|---|
| **0** | Authentification, rôles techniques | ✅ fait |
| **1** | Référentiel produits + fournisseurs | 🚧 en cours — CRUD posé, voir [`reuse-totalis.md`](reuse-totalis.md#referentiel--produits--fournisseurs) |
| **2** | Réception / entrée en stock **avec lots et péremption**, journal des mouvements | 🚧 en cours — commandes fournisseur + réception posées, voir [`reuse-totalis.md`](reuse-totalis.md#approvisionnement--commandes--réception) |
| **3** | **Vente au comptoir + caisse** — le cœur POS | 🚧 en cours — session de caisse, vente FEFO/paiement mixte/annulation posées, voir [`reuse-totalis.md`](reuse-totalis.md#vente-caisse--pos-session-de-caisse-paiement) |
| **4** | Alertes seuils et péremption | à faire |
| **5** | Inventaire (tournant et général), transferts réserve/rayon | 🚧 en cours — comparaison comptage/stock posée (sans ajustement automatique), voir [`reuse-totalis.md`](reuse-totalis.md#stock-lots--lots-péremption-mouvements-fefo) |
| **6** | Ordonnances, substitution, puis stupéfiants | à faire |
| **7** | Clients, crédit, tiers payant | à faire |
| **8** | Pilotage et indicateurs | à faire |
| **9** | Multi-officine (si le besoin se confirme) | hypothétique |

**Deux décisions à ne pas reporter**, même si leurs modules arrivent tard : le **lot** dans le modèle
de stock (lot 2) et le **lot délivré** sur la ligne de vente (lot 3). Les rajouter après coup
signifierait un stock sans traçabilité et un historique de ventes inexploitable pour un rappel
sanitaire — c'est-à-dire une reprise de données impossible.

À l'inverse, le multi-site (lot 9) ne doit **pas** être anticipé : un `siteId` optionnel existe déjà
sur `User`, c'est suffisant comme point d'accroche.

## 17. Points à confirmer avec le métier

À valider avec un pharmacien titulaire djiboutien avant de coder les modules concernés. Les hypothèses
proposées ici sont des positions de départ raisonnables, pas des décisions.

**Réglementaire**
1. Régime légal des stupéfiants à Djibouti : registre, forme d'ordonnance, durées maximales.
2. Mentions obligatoires sur le ticket de caisse et la facture.
3. Taux de TVA applicables (médicament vs parapharmacie) — exonération possible sur le médicament.
4. Durées légales d'archivage (ordonnances, registres, tickets).
5. Existe-t-il un référentiel national des médicaments (codes, prix administrés) ?

**Pratiques de l'officine**
6. Le **déconditionnement** est-il pratiqué, et sur quels rayons ? *(à confirmer)* — en attendant,
   anticipé côté modélisation : un futur champ de paramétrage par produit (« déconditionnement
   activé ») sera probablement nécessaire plutôt qu'une règle globale par rayon ; pas encore ajouté à
   `Produit` (pas par anticipation), noté ici pour quand ce point sera tranché.
7. Politique de **retour client** sur médicament : destruction systématique ou remise en stock ?
8. Conditions de **reprise des périmés** par les grossistes (délai avant péremption).
9. Seuil de refus d'un lot à la réception sur péremption courte.
10. Tolérance d'écart de caisse acceptée.

**Écosystème**
11. Quels **tiers payants** réels (CNSS, assurances privées, conventions d'entreprise) et quels taux ?
12. Quels services de **mobile money** à intégrer ?
13. Matériel du comptoir : douchette, imprimante ticket, tiroir-caisse, lecteur de carte — modèles et
    protocoles.
14. Mode **hors ligne** nécessaire ? Si la connexion est instable, une caisse qui s'arrête est
    inacceptable — mais la synchronisation d'un stock multi-poste hors ligne est un chantier lourd.
    À trancher tôt, car c'est une décision d'architecture, pas une fonctionnalité.
15. Langue : français seul, ou français + arabe dans l'interface ?

**Standards et conformité** — remontés en comparant ce document aux référentiels internationaux
(FIP/WHO Good Pharmacy Practice, cahier des charges LGO français, GS1). Les trois premiers viennent de
pratiques françaises qui n'ont pas d'équivalent confirmé à Djibouti ; à garder comme options tant
qu'un pharmacien titulaire local ne les a pas validées ou écartées.
16. **Alerte PGR (Plan de Gestion des Risques)** — manque à la table d'alertes §11. Le cahier des
    charges LGO impose une alerte dédiée pour les médicaments sous suivi renforcé post-AMM, distincte
    d'une simple alerte de stock. À ajouter comme alerte #16 si un référentiel équivalent existe à
    Djibouti. Source : [Référentiel LGO Vague 2 / DSR-PHA-LGO](https://esante.gouv.fr/sites/default/files/media_entity/documents/dsr-pha-lgo-va1.pdf),
    [actualité Ordre des pharmaciens sur les alertes PGR en LAD](https://www.ordre.pharmacien.fr/les-communications/focus-sur/les-actualites/l-authentification-des-medicaments-integree-dans-les-bonnes-pratiques-de-dispensation-a-l-officine).
17. **Refus de substitution : pharmacien vs patient, deux faits distincts.** §9.2 trace « qui,
    pourquoi » pour la substitution mais ne distingue pas *la décision du pharmacien de ne pas
    substituer* du *refus du patient d'accepter la substitution proposée* — ce second cas a des
    conséquences de remboursement différentes et doit être son propre champ, pas fusionné avec le
    premier. Source : [Bonnes Pratiques de Dispensation des médicaments (Ordre des pharmaciens)](https://www.ordre.pharmacien.fr/mediatheque/fichiers/documents-pages/bonnes-pratiques-de-dispensation-des-medicaments),
    [Arrêté du 28 novembre 2016 (Légifrance)](https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000033507641).
18. **Code pivot produit : GS1 GTIN + DataMatrix plutôt qu'un code interne isolé.** §3 part du principe
    qu'aucun code national type CIP n'est exploitable à Djibouti, donc le code interne Molecule+ est la
    clé pivot. Le standard mondial pour ce problème exact est le code-barres 2D **GS1 DataMatrix**, qui
    encode produit + lot + péremption + n° de série en un seul scan — déployé dans 75+ pays, dont
    l'Éthiopie et l'Égypte dans la région. Pas urgent pour le MVP (saisie manuelle du lot reste
    acceptable au lot 2), mais à évaluer avant de figer `Produit.codeBarre` sur un simple EAN si la
    douchette cible doit un jour lire le lot/péremption directement. Source :
    [GS1 Healthcare Reference Book 2022-2023](https://www.gs1.org/v2/system/files/reference_book_2022-2023_fullbook_0.pdf),
    [GS1 DataMatrix — rôle dans l'identification produit en santé](https://www.gs1.org/resources/articles/key-role-gs1-datamatrix-barcodes-product-identification-healthcare).
19. **Authentification anti-contrefaçon à la dispensation.** Absent du document actuel. Les bonnes
    pratiques françaises imposent de vérifier et désactiver le numéro de série du produit au moment de
    la délivrance (lutte anti-contrefaçon, via le LGO). Djibouti important la quasi-totalité de ses
    médicaments (§5.1), le risque de contrefaçon n'est pas théorique — à évaluer avec le titulaire,
    même si l'infrastructure de sérialisation sous-jacente (répertoire national des numéros de série)
    n'existe probablement pas encore localement. Source :
    [L'authentification des médicaments intégrée dans les bonnes pratiques de dispensation (Ordre des pharmaciens)](https://www.ordre.pharmacien.fr/les-communications/focus-sur/les-actualites/l-authentification-des-medicaments-integree-dans-les-bonnes-pratiques-de-dispensation-a-l-officine).

**Écran de vente** — remontés en maquettant l'écran §8 avant de le coder (voir
[`maquettes-vente.md`](maquettes-vente.md), piste B retenue). Les deux premiers bloquent le schéma
de données, pas seulement l'interface.
20. **La vente en attente réserve-t-elle le stock ?** §8.4 le *propose* (expiration automatique à
    2 h), ce n'est pas tranché. Si oui, le stock a un **troisième état** entre disponible et vendu,
    et `MouvementStock` doit le porter — à décider avant d'écrire les modèles de vente.
21. **Les deux listes fermées de motifs** : motifs de levée d'un blocage ordonnance, et motifs
    d'écart de caisse à la clôture. Celles des maquettes sont des propositions. Choix dans une
    liste et jamais en texte libre, pour qu'un motif se relise six mois plus tard — la tolérance
    d'écart en DJF manque aussi (entrée 10).
22. **Qui peut lever un blocage ordonnance** : un adjoint seul, ou le titulaire pour certaines
    classes de produits ? Les stupéfiants sortent du mécanisme — §9.3 impose un blocage dur, non
    levable.

**Alertes** — remontés en complétant le module §11 (13 types sur 15, auto-résolution, seuils
paramétrables). Aucun ne bloque le code livré : chacun a une position de départ appliquée.
23. **Un rappel sanitaire se lève-t-il ?** Déclarer un rappel bloque le lot définitivement : il
    n'existe aucune action inverse. Position de départ assumée — un rappel n'est pas une case à
    décocher, et un rappel lancé par erreur se corrige en base, pas d'un clic au comptoir. Mais
    si un grossiste lève réellement un rappel après analyse (lot finalement conforme), il faudra
    une action tracée, pas une simple remise à `actif`.
24. **L'écart d'inventaire toléré se mesure-t-il en unités ou en valeur ?** Implémenté en
    **unités**, parce qu'une ligne d'inventaire ne porte aujourd'hui aucune valorisation. 3
    comprimés manquants et 3 boîtes d'insuline manquantes déclenchent donc la même alerte, ce
    qui est faux économiquement. Un seuil en valeur (ou en %) suppose de valoriser chaque ligne
    au PMP au moment du comptage — à trancher avec le titulaire : préfère-t-il surveiller des
    quantités ou de l'argent ?
25. ~~**Quand une alerte doit-elle être détectée ?**~~ **Tranchée : en arrière-plan, à intervalle
    régulier** (5 minutes par défaut), indépendamment de toute consultation. La détection tournait
    à l'ouverture de l'écran, ce qui faisait qu'une rupture survenue pendant la nuit n'existait
    qu'au premier matin où quelqu'un regardait — or c'est précisément quand personne ne regarde
    qu'une alerte compte. Un bouton « Rafraîchir » reste disponible pour forcer un recalcul
    immédiat juste après une action (réception, inventaire). Ce qui reste à confirmer avec le
    métier n'est plus le principe mais **le rythme** : 5 minutes est un choix par défaut, pas une
    règle de gestion. Une officine qui reçoit deux livraisons par jour n'a pas le même besoin
    qu'une qui en reçoit dix.
