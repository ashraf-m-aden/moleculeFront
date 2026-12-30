import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LotService } from 'services/stock-lots/lot.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { STATUT_LOT_LABELS, STATUT_LOT_BADGE, STATUT_LOT_OPTIONS } from 'core/structure/lot-labels';
import { joursAvantPeremption, classeBadgePeremption } from 'core/structure/peremption';
import { Lot, ProduitLot } from 'core/types/Lot';
import { Fournisseur } from 'core/types/Fournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-lot-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './lot-list.component.html',
  styleUrls: ['../../../../shared/styles/ecrans.scss'],
})
export class LotListComponent {
  private readonly lotService = inject(LotService);
  private readonly fournisseurService = inject(FournisseurService);

  readonly statutLabels = STATUT_LOT_LABELS;
  readonly statutBadge = STATUT_LOT_BADGE;
  readonly statutOptions = STATUT_LOT_OPTIONS;

  readonly lots = signal<Lot[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  recherche = '';
  filtreStatut = '';
  filtreFournisseur = '';
  filtrePeremption = '';

  readonly peremptions = ['', 'bientot', 'urgent'] as const;
  /** Nombre de lots par fenêtre de péremption, avec les autres filtres en cours. */
  readonly nombres = signal<Record<string, number>>({});

  constructor() {
    this.fournisseurService.list().subscribe((fournisseurs) => this.fournisseurs.set(fournisseurs));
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

  filtrerPeremption(peremption: string): void {
    this.filtrePeremption = peremption;
    this.rechercher();
  }

  /** « J-12 » avant la péremption, « J+3 » une fois dépassée. */
  echeance(jours: number): string {
    return `J${jours >= 0 ? '-' : '+'}${Math.abs(jours)}`;
  }

  private compter(): void {
    for (const peremption of this.peremptions) {
      this.lotService
        .listPagine({
          q: this.recherche || undefined,
          statut: this.filtreStatut || undefined,
          fournisseur: this.filtreFournisseur || undefined,
          peremption: peremption || undefined,
          page: 1,
          limite: 1,
        })
        .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [peremption]: total })));
    }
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
    return joursAvantPeremption(lot.datePeremption);
  }

  /** Classe de badge informative sur la proximité de péremption — distincte du badge de `statut`. */
  classeBadgePeremption(jours: number | null): string | null {
    return classeBadgePeremption(jours);
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.compter();

    this.lotService
      .listPagine({
        q: this.recherche || undefined,
        statut: this.filtreStatut || undefined,
        fournisseur: this.filtreFournisseur || undefined,
        peremption: (this.filtrePeremption as 'bientot' | 'urgent' | '') || undefined,
        page: this.page(),
        limite: this.limite(),
      })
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
