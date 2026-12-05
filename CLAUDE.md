# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Document vivant.** Ce repo est au tout début de son existence (socle d'authentification seulement).
> Mets ce fichier à jour à chaque fois qu'une décision d'architecture ou un module significatif est
> ajouté — ne laisse pas la doc dériver du code comme point de départ, construis-la en même temps.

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

### État actuel (socle d'authentification uniquement)

Rien d'autre que la connexion n'est implémenté pour l'instant. Pas de NgRx store branché, pas de
module métier (stock/ventes/ordonnances) — ces fondations seront posées au fur et à mesure, pas par
anticipation.

```
src/
├── app/
│   ├── authentication/login/   # page de connexion
│   ├── dashboard/               # placeholder post-connexion, à remplacer par le vrai tableau de bord
│   ├── app.config.ts            # providers (router, http, i18n)
│   └── app.routes.ts            # '/connection' (login) et '/dashboard' (protégée)
├── core/
│   ├── interceptor/auth.interceptor.ts
│   ├── guard/authenticated.guard.ts
│   └── types/User.ts
├── services/core/auth.service.ts
├── assets/scss/                 # _tokens.scss + _mixins.scss, repris de Totalis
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

### Identité visuelle

`src/assets/scss/_tokens.scss` et `_mixins.scss` reprennent un **sous-ensemble volontairement partiel**
du design system de Totalis (`totalis/src/assets/scss/_variables.scss` et `_mixins.scss`) — seulement
ce qu'utilise l'écran de connexion (palette, boutons, cartes). Étoffe ce fichier au fil des écrans
suivants plutôt que de copier tout Totalis d'un coup : ça garde le fichier lisible et évite d'embarquer
des styles qui ne servent à rien ici.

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

Mets ces trois docs à jour en même temps que le code, pas après coup. En particulier : toute règle de
gestion décidée (ou invalidée par un pharmacien) se note dans `metier-officine.md` avant d'être codée.
