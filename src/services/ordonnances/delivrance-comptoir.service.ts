import { Injectable } from '@angular/core';
import { LigneCaisse } from 'services/vente-caisse/vente-attente.service';

/**
 * Passe de l'écran d'ordonnance au comptoir les lignes à délivrer. En mémoire
 * seulement : rien n'est enregistré tant que la vente n'est pas validée.
 */
@Injectable({ providedIn: 'root' })
export class DelivranceComptoirService {
  private lignes: LigneCaisse[] = [];

  preparer(lignes: LigneCaisse[]): void {
    this.lignes = lignes;
  }

  /** Une seule fois : le comptoir suivant repart vide. */
  prendre(): LigneCaisse[] {
    const lignes = this.lignes;
    this.lignes = [];
    return lignes;
  }
}
