import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ReassortService } from 'services/approvisionnement/reassort.service';
import { LigneReassort } from 'core/types/Reassort';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

// Détection du besoin « sur seuil » (docs/metier-officine.md §5.2, chemin 2
// des 3 prévus) — lecture seule : ça signale, ça ne crée jamais de commande
// tout seul. Le chemin 3 (proposition calculée sur ventes moyennes) reste
// hors de portée tant que la vente n'existe pas (lot 3).
@Component({
  selector: 'app-reassort-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './reassort-list.component.html',
})
export class ReassortListComponent {
  private readonly reassortService = inject(ReassortService);

  readonly lignes = signal<LigneReassort[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  filtreCriticite = '';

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

  nomFournisseur(ligne: LigneReassort): string {
    return ligne.fournisseurPrefere?.raisonSociale ?? '—';
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.reassortService.listPagine({ criticite: this.filtreCriticite || undefined, page: this.page(), limite: this.limite() }).subscribe({
      next: ({ items, total }) => {
        this.lignes.set(items);
        this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('APPROVISIONNEMENT.REASSORT.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
