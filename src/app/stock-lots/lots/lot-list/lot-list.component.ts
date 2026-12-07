import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LotService } from 'services/stock-lots/lot.service';
import { STATUT_LOT_LABELS, STATUT_LOT_BADGE, STATUT_LOT_OPTIONS } from 'core/structure/lot-labels';
import { Lot, ProduitLot } from 'core/types/Lot';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';

// Paliers de surveillance de péremption — molecule-plus-front/docs/
// metier-officine.md §7.3. Purement informatif à l'affichage : rien ici ne
// modifie `statut`, qui reste un champ saisi/géré séparément (aucune tâche
// planifiée ne le fait basculer automatiquement pour l'instant).
const SEUIL_A_ECOULER_JOURS = 90;
const SEUIL_A_RETIRER_JOURS = 30;
const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-lot-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent],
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
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  recherche = '';
  filtreStatut = '';

  constructor() {
    this.charger();
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.charger();
  }

  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.page.set(1);
    this.charger();
  }

  rechercher(): void {
    this.page.set(1);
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

    this.lotService
      .listPagine({ q: this.recherche || undefined, statut: this.filtreStatut || undefined, page: this.page(), limite: this.limite() })
      .subscribe({
        next: ({ items, total }) => {
          this.lots.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }
}
