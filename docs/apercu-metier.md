# Molecule+ — aperçu métier

> Ce document est la vue d'ensemble : **quoi, pour qui, et dans quel ordre**. Pour le détail du
> fonctionnement réel d'une officine — réception, lots, péremption, caisse, ordonnances, alertes,
> matrice de droits — voir **[`metier-officine.md`](metier-officine.md)**.

## Qu'est-ce que Molecule+ ?

Molecule+ est un logiciel de gestion pour **pharmacies d'officine** — les pharmacies de ville/quartier, indépendantes, par opposition aux pharmacies internes d'hôpital. Marché de lancement : Djibouti et la zone francophone (locale `fr-FR`, devise DJF), avec la même rigueur professionnelle que Totalis mais un produit et un code entièrement séparés.

## À qui s'adresse-t-il ?

L'échelle de référence est une **grande officine** : plusieurs postes de caisse tenus en parallèle, une
équipe aux métiers distincts, un rayon et une réserve séparés. C'est ce qui impose dès la conception
des droits par rôle, un stock localisé et des caisses individuellement identifiées.

- Le **pharmacien titulaire**, qui suit son stock, ses ventes, ses marges et porte la responsabilité réglementaire.
- Les **pharmaciens adjoints**, qui assurent l'acte pharmaceutique (dispensation, ordonnances, stupéfiants).
- Les **préparateurs, caissiers et magasiniers**, qui vendent, réceptionnent et rangent au quotidien.
- À terme, potentiellement un **réseau de plusieurs officines** d'un même groupe (multi-site), sur le modèle multi-tenant déjà éprouvé par Totalis (`company`/`siteId`).

Le détail des rôles et de leurs droits est en [§4 de `metier-officine.md`](metier-officine.md#4-les-acteurs-et-leurs-rôles).

## Lien avec Totalis

Molecule+ est un **cousin visuel** de Totalis — même palette, même typographie, même langage d'interface — mais **pas un module de Totalis**. Les deux projets :

- ont des dépôts de code séparés (front et back indépendants) ;
- ont leur propre base de données ;
- ne partagent aucune dépendance d'exécution entre eux.

La distinction métier est nette : Totalis gère la pharmacie **interne** d'un établissement hospitalier (dispensation vers les services de soins, voir le module `pharmacie_intern` de Totalis) ; Molecule+ gère une **officine indépendante** qui vend directement au public.

## Roadmap fonctionnelle

L'authentification est la première brique posée ; elle sert de socle à tout le reste. L'ordre des
briques suivantes est contraint par les dépendances de données — on ne peut pas vendre sans stock, ni
avoir du stock sans réception :

| Lot | Contenu |
|---|---|
| **0** | Authentification ✅ |
| **1** | Référentiel produits + fournisseurs 🚧 |
| **2** | Réception / entrée en stock avec **lots et péremption**, journal des mouvements |
| **3** | **Vente au comptoir + caisse** — le cœur du produit |
| **4** | Alertes (seuils, péremption) |
| **5** | Inventaire, transferts réserve/rayon |
| **6** | Ordonnances, substitution, stupéfiants |
| **7** | Clients, crédit, tiers payant |
| **8** | Pilotage et indicateurs |
| **9** | Multi-officine, si le besoin se confirme |

Détail de chaque lot et des décisions de modélisation à ne pas reporter :
[§16 de `metier-officine.md`](metier-officine.md#16-découpage-de-livraison).

Un certain nombre de règles de gestion restent à valider avec un pharmacien titulaire djiboutien
(réglementation des stupéfiants, TVA, déconditionnement, tiers payants, besoin d'un mode hors
ligne) — elles sont listées en
[§17](metier-officine.md#17-points-à-confirmer-avec-le-métier). Les hypothèses prises en attendant y
sont explicites, pour qu'aucune ne passe pour une décision actée.
