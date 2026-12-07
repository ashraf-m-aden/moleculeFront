import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LotService } from 'services/stock-lots/lot.service';
import { STATUT_LOT_LABELS, STATUT_LOT_BADGE, STATUT_LOT_OPTIONS } from 'core/structure/lot-labels';
import { Lot, ProduitLot } from 'core/types/Lot';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

// Paliers de surveillance de péremption — molecule-plus-front/docs/
// metier-officine.md §7.3. Purement informatif à l'affichage : rien ici ne
// modifie `statut`, qui reste un champ saisi/géré séparément (aucune tâche
// planifiée ne le fait basculer automatiquement pour l'instant).
const SEUIL_A_ECOULER_JOURS = 90;
const SEUIL_A_RETIRER_JOURS = 30;

@Component({
  selector: 'app-lot-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent],
  templateUrl: './lot-list.component.html',
})
export class LotListComponent {
  private readonly lotService = inject(LotService);

  readonly statutLabels = STATUT_LOT_LABELS;
  readonly statutBadge = STATUT_LOT_BADGE;
  readonly statutOptions = STATUT_LOT_OPTIONS;

  readonly lots = signal<Lot[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  recherche = '';
  filtreStatut = '';

  constructor() {
    this.charger();
  }

  produitDe(lot: Lot): ProduitLot {
    return lot.produit as ProduitLot;
  }

  nomFournisseur(lot: Lot): string {
    if (!lot.fournisseur) return '—';
    return typeof lot.fournisseur === 'string' ? lot.fournisseur : lot.fournisseur.raisonSociale;
  }

  /** Jours restants avant péremption, ou `null` si le lot n'en porte pas (parapharmacie par ex.). */
  joursAvantPeremption(lot: Lot): number | null {
    if (!lot.datePeremption) return null;
    const diff = new Date(lot.datePeremption).getTime() - Date.now();
    return Math.floor(diff / 86400000);
  }

  /** Classe de badge informative sur la proximité de péremption — distincte du badge de `statut`. */
  classeBadgePeremption(jours: number | null): string | null {
    if (jours === null) return null;
    if (jours < 0) return 'badge--danger';
    if (jours <= SEUIL_A_RETIRER_JOURS) return 'badge--danger';
    if (jours <= SEUIL_A_ECOULER_JOURS) return 'badge--warning';
    return null;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.lotService.list({ q: this.recherche || undefined, statut: this.filtreStatut || undefined }).subscribe({
      next: (lots) => {
        this.lots.set(lots);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
