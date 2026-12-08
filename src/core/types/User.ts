export interface UserLoad {
  _id: string;
  login: string;
  name: string;
  roles: string[];
  siteId: string | null;
  // Préférences personnelles — modifiables uniquement par l'utilisateur
  // lui-même depuis /profil (services/core/profil.service.ts), jamais par
  // cette route admin/comptes (voir UserUpdateInput ci-dessous, qui ne les
  // porte volontairement pas).
  theme: string;
  langue: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Ce que le formulaire de création envoie — le login et le mot de passe ne sont modifiables qu'à la création. */
export interface UserCreateInput {
  login: string;
  password: string;
  name: string;
  roles: string[];
  siteId?: string | null;
}

/** Ce que le formulaire d'édition envoie — jamais login/password par cette route, voir molecule-plus-back/app/routes/users.js. */
export interface UserUpdateInput {
  name: string;
  roles: string[];
  siteId?: string | null;
  enabled: boolean;
}
