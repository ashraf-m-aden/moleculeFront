/** Reflet du rapport renvoyé par les routes POST /api/<module>/import (backend). */
export interface RapportImport {
  total: number;
  crees: number;
  misAJour: number;
  erreurs: { ligne: number; message: string }[];
}
