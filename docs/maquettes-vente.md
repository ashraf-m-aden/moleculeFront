# Maquettes de l'écran de vente (lot 3)

> **État au moment de l'écriture de ce document (décisions de design + questions métier ci-dessous,
> toujours valables) : maquettes seulement**, rien dans `src/` ni dans `molecule-plus-back`. **Depuis**,
> le module `vente-caisse` a en réalité été construit directement en code sans attendre la reprise de
> cette maquette, puis le comptoir a été reskinné dessus après coup — voir la note en tête de
> « Portée du travail restant » plus bas et `CLAUDE.md` pour l'état actuel.

L'écran de vente est le cœur du produit ([`metier-officine.md` §8](metier-officine.md#8-la-vente-au-comptoir)
— « tout le reste existe pour que cet écran soit rapide et juste »). Il a donc été maquetté
**avant** d'écrire la moindre ligne de module, contrairement à `referentiel` ou
`approvisionnement` qui ont été conçus directement en code à partir du métier — bien que, dans la
pratique, le code soit finalement arrivé avant que cette maquette ne soit réconciliée avec lui (voir
plus bas).

## Fichiers

| Fichier | Contenu |
| --- | --- |
| [`maquettes/vente-3-pistes.html`](maquettes/vente-3-pistes.html) | Les 3 pistes proposées, côte à côte, avec tableau comparatif |
| [`maquettes/vente-piste-b-etats.html`](maquettes/vente-piste-b-etats.html) | La piste retenue (B), déroulée en 7 états |

Ces deux fichiers sont les **sources** de deux Artifacts publiés sur `claude.ai` (pages privées
tant qu'elles ne sont pas partagées) :

- 3 pistes — <https://claude.ai/code/artifact/19a1e8cd-adfb-48bd-9923-ae183ee46efb>
- piste B, tous les états — <https://claude.ai/code/artifact/80b03d75-d167-43ec-a49c-ed72a0af0154>

Ce sont des pages HTML autonomes (aucun script, aucune dépendance réseau hors Google Fonts) :
elles s'ouvrent directement dans un navigateur depuis le dépôt. Elles n'ont volontairement pas de
balises `<!doctype>`/`<html>`/`<body>` — c'est le format attendu par l'outil de publication, qui
les enveloppe lui-même ; un navigateur reconstruit ces balises tout seul, le rendu local est donc
identique.

**Contrainte respectée dans les trois pistes : aucune couleur nouvelle.** Tout vient de
`src/assets/scss/_tokens.scss` — `$color-primary` `#0066cc`, `$color-primary-lighter` `#e6f2ff`
pour la sélection, `$color-success` `#00c853` pour l'encaissement, `$color-warning` `#ff9800`
(l'ambre que `dashboard-modules.ts` donne déjà à la catégorie `caisse`), `$color-danger` `#f44336`
pour les blocages, `$gradient-sidebar` pour le rail et la barre de scan. Les maquettes redéclarent
ces valeurs en variables CSS parce qu'elles sont hors du build Angular, pas parce qu'elles s'en
écartent — si un token change dans `_tokens.scss`, ces fichiers deviennent faux et doivent être
mis à jour avec lui.

## Les trois pistes proposées

Le métier est identique dans les trois (bandeau de session §8.1, recherche nom/DCI/code-barres dans
un seul champ §8.2, lot affecté en FEFO §7.2, stock et emplacement avant l'ajout, blocage
ordonnance levable §8.2, paiement mixte à *n* lignes dès le départ, mise en attente §8.4). Ce qui
change est la disposition et le geste de l'opérateur.

| | A · trois colonnes | **B · scan d'abord** | C · tuiles tactiles |
| --- | --- | --- | --- |
| Geste principal | Clavier + souris | **Douchette + touches de fonction** | Doigt |
| Recherche par DCI | Mise en avant | Même champ que le scan | Derrière un bouton |
| Largeur minimale | 1440 px confortable | **1280 px** | 1024 px (tablette) |
| Paiement mixte | Panneau fixe à droite | Panneau sur `F12` | Lignes empilées |
| Apprentissage | Immédiat | Quelques jours | Immédiat |
| Réutilise l'existant | Presque tout `_shared-ui.scss` | Nouvelles classes de ticket | Nouvelles tuiles + cibles 44 px |

**Piste B retenue.** §8 demande un écran rapide : B gagne sur la vitesse de saisie (un seul point
d'entrée, énorme, qui garde le focus) et sur la lisibilité du ticket (lignes à 15 px, relisibles à
un mètre). Son coût est réel et assumé : les raccourcis `F2`→`F12` s'apprennent, et un produit sans
code-barres fiable repasse par la recherche texte.

**Ce qui a été emprunté à C malgré le choix de B** : les lignes de paiement empilées. La part
assurance y est une **ligne de paiement**, pas une remise sur le ticket — le client doit voir ce que
son assurance a payé, et la facturation au tiers doit retrouver ce montant tel quel.

**Pourquoi pas A** : c'est la piste prudente, celle qui réutilise le plus de `_shared-ui.scss` et
ne demande aucune formation. Elle reste le repli si le premier déploiement se fait sur des postes
étroits (trois colonnes à 1280 px obligent à faire passer l'encaissement sous le ticket, et un
comptoir qui scrolle est un comptoir lent).

## Les 7 états de la piste B

Chaque état existe dans la maquette avec ses vraies valeurs (produits, lots, DJF).

1. **Comptoir au repos** — entre deux clients. Le champ de scan a le focus et le garde : c'est
   l'état par défaut, pas un écran vide à remplir. Le total reste affiché à `0` en gris clair pour
   que sa place ne bouge pas à l'arrivée de la première ligne. La barre d'état porte deux
   informations qui n'existent nulle part ailleurs : la dernière vente (pour répondre à « vous
   m'avez rendu combien ? ») et les lots qui approchent la péremption.
2. **Vente en cours avec un contrôle bloquant** — une ligne à ordonnance obligatoire sans
   ordonnance saisie. La ligne est barrée de rouge mais **reste comptée dans le total** :
   l'opérateur doit pouvoir annoncer le montant pendant qu'il appelle le pharmacien. `F12` est
   grisé et libellé « bloqué », jamais masqué (un bouton qui disparaît passe pour un bug).
3. **`F9` — levée du blocage ordonnance** — pharmacien identifié, motif choisi dans une **liste
   fermée**, précision facultative, entrée `AuditLog`. Le motif ne se tape jamais en texte libre :
   même principe que la correction d'import de réception (voir `CLAUDE.md`, module
   `approvisionnement`) — du texte libre ne se relit pas six mois plus tard quand une inspection
   demande pourquoi cette boîte est sortie sans ordonnance.
4. **`F12` — encaissement espèces** — le cas le plus fréquent est le plus court : Espèces
   présélectionné, curseur dans « Reçu », rendu calculé en direct. Le rendu est le **seul champ vert
   de l'écran** : c'est le chiffre qu'on annonce à voix haute et le seul qu'on risque de se tromper
   en sortant la monnaie. Le ticket reste lisible derrière le panneau, assombri.
5. **`F12` — paiement mixte non soldé** — part assurance calculée et non modifiable, reste
   réparti ligne par ligne, **reste à payer en ambre et validation éteinte** tant qu'il n'est pas à
   zéro. C'est volontairement cet état qui est maquetté, pas le total qui tombe pile.
6. **`F8` — ventes mises de côté** — chaque panier affiche le temps qui lui reste avant libération,
   en heures/minutes plutôt qu'en heure d'expiration (« 15 min » se décide plus vite que « expire à
   12:55 »). À l'expiration, le stock est relâché et le panier passe en « abandonné », tracé —
   jamais supprimé en silence.
7. **Clôture de session** — comptage **par moyen de paiement**, comparaison au théorique, écart
   imputé à un opérateur précis (§8.1). Tiers payant et crédit client apparaissent en gris **sans
   colonne « compté »** : ce sont des créances, pas de l'argent en caisse, et les mélanger au
   comptage fabriquerait un faux écart. Un écart au-delà de la tolérance rend le motif obligatoire
   et bloque la clôture. C'est le seul moment où l'on quitte vraiment l'écran de vente, donc un
   écran dédié et pas un panneau.

**Décision transversale sur les raccourcis** : les touches sans objet sont grisées, jamais
retirées. La liste garde la même hauteur et le même ordre d'un état à l'autre, pour que la mémoire
musculaire tienne.

## Questions ouvertes avant de coder

Reportées dans [`metier-officine.md` §17](metier-officine.md#17-points-à-confirmer-avec-le-métier)
(entrées 20 à 22), reprises ici avec leur conséquence technique.

1. **Réservation du stock pour une vente en attente** — §8.4 la *propose* (expiration 2 h), ce
   n'est pas tranché. C'est la seule question qui change le schéma de données : avec réservation,
   le stock a un **troisième état** entre disponible et vendu, et le journal de mouvements
   (`MouvementStock`) doit le porter. À décider **avant** d'écrire les modèles, pas après.
2. **Les deux listes fermées** — motifs de levée de blocage (état 3) et motifs d'écart de caisse
   (état 7). Celles de la maquette sont des propositions. La tolérance d'écart en DJF manque aussi
   (§17 entrée 10).
3. **Qui peut lever quoi** — un adjoint seul, ou le titulaire pour certaines classes ? Et les
   stupéfiants sortent du mécanisme : §9.3 impose un blocage dur, non levable.
4. **Les services de mobile money réellement intégrés** (§17 entrée 12) — le modèle porte *n*
   paiements quoi qu'il arrive, mais les libellés du panneau restent génériques tant que ce n'est
   pas tranché.
5. **La tenue à 1280 px sur le poste réel du comptoir** (§17 entrée 13, matériel) — avant de figer
   la largeur du rail de raccourcis à 272 px.

## Portée du travail restant

> **Mise à jour** : ce document a été écrit avant que le module `vente-caisse` existe dans le code —
> la section ci-dessous décrivait donc, à l'origine, tout ce qui restait à construire. Le module
> entier (backend et front : `SessionCaisse`/`Vente`/`Paiement`, FEFO, `MouvementStock`,
> numérotation, et le comptoir lui-même) a depuis été construit **directement en code**, sans
> attendre que cette maquette soit reprise — voir `CLAUDE.md` § « Module `vente-caisse` ». Ce n'est
> qu'après coup que `vente-comptoir` a été reskinné sur la piste « scan d'abord » décrite ici (voir
> `CLAUDE.md` § « Écran de vente — rebâti sur la piste scan d'abord »). Ce qui suit distingue donc ce
> qui est fait de ce qui manque encore, plutôt que de décrire un écran entièrement à construire.

Fait :

- Comptoir reskinné (`vente-comptoir.component.*`) : champ de scan, ticket, panneau d'encaissement
  `F12`, levée de blocage ordonnance `F9` (liste fermée de motifs), mise en attente `F8`, `Échap`.

Pas fait, par choix documenté (voir `CLAUDE.md` pour le détail de chaque écart) :

- **Réservation de stock pour une vente en attente** — toujours la question ouverte §17 entrée 20,
  non tranchée. Tant qu'elle ne l'est pas, `F8` reste une mise de côté côté navigateur uniquement,
  sans effet sur le stock.
- **Les deux listes fermées, non validées par un pharmacien** — motifs de levée de blocage
  (`core/structure/vente-caisse-motifs.ts`, repris des 4 propositions ci-dessus) et motifs d'écart de
  caisse (jamais écrits, voir le point suivant).
- **L'état 7 (clôture)** — `session-detail` garde son rapprochement théorique/compté déjà existant,
  sans le reskin visuel ni la justification d'écart par liste fermée.
- **`F2` (client) et `F4` (remise)** — aucun modèle `Client` ni champ de remise n'existe ; visibles
  dans le panneau de raccourcis mais désactivés en permanence, libellés « pas encore disponible ».
- **La double identification pharmacien pour lever un blocage** (état 3 de la maquette) — le backend
  vérifie déjà le rôle de l'opérateur connecté (`ROLES_DISPENSATION`), pas celui d'une deuxième
  personne qui s'authentifierait à la volée sans fermer la session en cours ; cette fonctionnalité
  n'existe pas et n'a pas été construite ici.
