# Guide administratif — molecule-plus-front

## Structure du dossier

```
molecule-plus-front/
├── src/
│   ├── app/
│   │   ├── authentication/login/   # page de connexion
│   │   ├── dashboard/              # placeholder post-connexion
│   │   ├── app.config.ts           # providers (router, http, i18n...)
│   │   └── app.routes.ts
│   ├── core/
│   │   ├── interceptor/auth.interceptor.ts
│   │   ├── guard/authenticated.guard.ts
│   │   └── types/User.ts
│   ├── services/core/auth.service.ts
│   ├── assets/scss/                # tokens + mixins repris de Totalis
│   └── environments/
├── public/assets/i18n/             # fr.json, en.json (ngx-translate)
├── docs/
│   ├── apercu-metier.md
│   ├── metier-officine.md
│   ├── reuse-totalis.md
│   └── guide-administratif.md
└── angular.json / package.json / tsconfig.json
```

`tsconfig.json` a `baseUrl: "./src/"`, comme Totalis — les imports du style `core/...`, `services/...`, `environments/...` se résolvent depuis `src/`, pas depuis `src/app/`.

## Lancer en local

Prérequis : Node.js 18+, et l'API `molecule-plus-back` démarrée (voir son propre guide administratif).

```bash
cd molecule-plus-front
npm install
npm start          # ng serve --port 4300 (voir angular.json)
```

L'application est servie sur `http://localhost:4300`.

## Variables d'environnement

Pas de fichier `.env` côté frontend (c'est une app Angular statique) — la configuration se fait via `src/environments/environment.ts` (production) et `environment.development.ts` (dev, utilisé par `ng serve`/`npm start`). Actuellement, la seule valeur est :

```ts
apiUrl: 'http://localhost:4301/api'
```

À changer si l'API tourne sur un autre port/hôte.

## Comment le frontend et le backend communiquent

- Authentification par **cookies httpOnly** posés par l'API (`accessToken`, `refreshToken`) — pas de token stocké en clair côté client. `AuthService` ne garde que l'id utilisateur en `localStorage`, pour savoir qu'une session a existé.
- Toutes les requêtes HTTP passent par `core/interceptor/auth.interceptor.ts`, qui ajoute `withCredentials: true` et gère le rafraîchissement automatique du token (401 `TOKEN_EXPIRED`/`NO_TOKEN` → tentative de refresh ; échec → déconnexion + redirection vers `/connection`).
- Port dev frontend : **4300**. Port dev backend : **4301**. Le backend doit autoriser `http://localhost:4300` dans sa variable `CORS_ORIGIN` (c'est la valeur par défaut de son `.env.example`).
- Variable d'environnement backend propre aux alertes : **`ALERTES_INTERVALLE_MS`** — rythme du
  recalcul des alertes en arrière-plan, 5 minutes par défaut. `0` désactive le planificateur, et les
  alertes ne sont alors recalculées que par le bouton « Rafraîchir » de l'écran. Détail dans le
  CLAUDE.md du backend, § planificateur d'alertes.

## Identité visuelle

`src/assets/scss/_tokens.scss` et `_mixins.scss` reprennent un sous-ensemble du design system de Totalis (`totalis/src/assets/scss/_tokens.scss` et `_mixins.scss`) : palette de couleurs, typographie, boutons, cartes. Volontairement partiel pour l'instant (juste ce qu'utilise l'écran de connexion) — à étoffer au fil des écrans suivants plutôt que de copier tout Totalis d'un bloc, pour garder le fichier lisible et éviter d'embarquer des styles qui ne servent à rien ici.

## Créer un utilisateur de test

Le seed se fait côté backend : voir `molecule-plus-back/docs/guide-administratif.md`, section « Créer l'utilisateur de test » (`npm run seed`, identifiants `admin` / `admin1234`).
