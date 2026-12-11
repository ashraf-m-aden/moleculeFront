// Reflet de molecule-plus-back/app/models/parametre.js — UN SEUL document
// pour toute l'app (pas de multi-tenant). "logo" suit le pattern Totalis
// (branding.service.ts) : base64 stocké tel quel, PNG/JPEG/SVG/WebP,
// 200 Ko max — voir CLAUDE.md § "Mon profil & Paramètres" pour le détail.

export interface Logo {
  data: string; // data URL base64
  mimeType: string;
  sizeBytes: number;
}

/**
 * Seuils des alertes (§11). Chaque défaut reproduit exactement le
 * comportement codé en dur avant leur existence : un écran laissé vide ne
 * change rien. La comparaison est strictement supérieure côté serveur, donc
 * un seuil à 0 revient bien à "tout écart non nul".
 */
export interface SeuilsAlertes {
  /** Écart d'inventaire (#7), en unités, valeur absolue. */
  seuilEcartInventaire: number;
  /** Écart de caisse (#8), montant absolu toléré à la fermeture. */
  toleranceEcartCaisse: number;
  /** Session non fermée (#9), "HH:MM". Vide = pas d'heure connue, approximation "ouverte un autre jour". */
  heureFermeture: string;
  /** Dormant (#6), jours sans aucune vente au-delà desquels un produit en stock est signalé. */
  joursDormant: number;
}

export interface Parametre {
  _id: string;
  pharmacieNom: string;
  pharmacieAdresse: string;
  pharmacieTelephone: string;
  logo: Logo | null;
  tauxTVADefaut: number;
  alertes: SeuilsAlertes;
  createdAt: string;
  updatedAt: string;
}

export interface ParametreInput {
  pharmacieNom?: string;
  pharmacieAdresse?: string;
  pharmacieTelephone?: string;
  logo?: Logo | null;
  tauxTVADefaut?: number;
  /** Partiel : un seuil absent n'écrase pas celui déjà enregistré (voir PUT /parametres). */
  alertes?: Partial<SeuilsAlertes>;
}

export const MAX_LOGO_BYTES = 200 * 1024;
export const MIME_LOGO_AUTORISES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
