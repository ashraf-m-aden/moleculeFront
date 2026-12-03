# Molecule+ — aperçu métier

## Qu'est-ce que Molecule+ ?

Molecule+ est un logiciel de gestion pour **pharmacies d'officine** — les pharmacies de ville/quartier, indépendantes, par opposition aux pharmacies internes d'hôpital. Marché de lancement : Djibouti et la zone francophone (locale `fr-FR`, devise DJF), avec la même rigueur professionnelle que Totalis mais un produit et un code entièrement séparés.

## À qui s'adresse-t-il ?

- Le **pharmacien titulaire** d'une officine, qui a besoin de suivre son stock, ses ventes et sa rentabilité.
- Les **préparateurs/vendeurs** au comptoir, qui enregistrent les ventes au quotidien.
- À terme, potentiellement un **réseau de plusieurs officines** d'un même groupe (multi-site), sur le modèle multi-tenant déjà éprouvé par Totalis (`company`/`siteId`).

## Lien avec Totalis

Molecule+ est un **cousin visuel** de Totalis — même palette, même typographie, même langage d'interface — mais **pas un module de Totalis**. Les deux projets :

- ont des dépôts de code séparés (front et back indépendants) ;
- ont leur propre base de données ;
- ne partagent aucune dépendance d'exécution entre eux.

La distinction métier est nette : Totalis gère la pharmacie **interne** d'un établissement hospitalier (dispensation vers les services de soins, voir le module `pharmacie_intern` de Totalis) ; Molecule+ gère une **officine indépendante** qui vend directement au public.

## Roadmap fonctionnelle (ébauche)

L'authentification est la première brique posée ; elle sert de socle à tout le reste. Fonctionnalités envisagées ensuite, par ordre de dépendance probable :

1. **Gestion de stock** — référencement des produits/médicaments, quantités, seuils d'alerte, péremptions.
2. **Ventes / caisse** — encaissement au comptoir, tickets de caisse, moyens de paiement.
3. **Ordonnances** — rattachement d'une vente à une prescription, suivi de la délivrance.
4. **Statistiques** — chiffre d'affaires, rotation des stocks, produits les plus vendus.
5. **Multi-officine** (optionnel, plus tard) — si le produit doit couvrir un réseau de plusieurs pharmacies.

Cette roadmap n'est qu'une ébauche de départ — à affiner au fur et à mesure que les besoins réels des pharmaciens utilisateurs se précisent.
