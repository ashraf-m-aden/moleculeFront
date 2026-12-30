// Reflet de molecule-plus-back/app/models/parametre.js — UN SEUL document
// pour toute l'app (pas de multi-tenant). "logo" suit le pattern Totalis
// (branding.service.ts) : base64 stocké tel quel, PNG/JPEG/SVG/WebP,
// 200 Ko max — voir CLAUDE.md § "Mon profil & Paramètres" pour le détail.

export interface Logo {
  data: string; // data URL base64
  mimeType: string;
  sizeBytes: number;
}

export interface Parametre {
  _id: string;
  pharmacieNom: string;
  pharmacieAdresse: string;
  pharmacieTelephone: string;
  logo: Logo | null;
  nif?: string;
  banqueNom?: string;
  banqueCompte?: string;
  tauxTVADefaut: number;
  createdAt: string;
  updatedAt: string;
}

export interface ParametreInput {
  pharmacieNom?: string;
  pharmacieAdresse?: string;
  pharmacieTelephone?: string;
  logo?: Logo | null;
  nif?: string;
  banqueNom?: string;
  banqueCompte?: string;
  tauxTVADefaut?: number;
}

export const MAX_LOGO_BYTES = 200 * 1024;
export const MIME_LOGO_AUTORISES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
