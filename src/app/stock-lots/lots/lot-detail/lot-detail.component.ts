import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LotService } from 'services/stock-lots/lot.service';
import { MouvementStockService } from 'services/stock-lots/mouvement-stock.service';
import { STATUT_LOT_LABELS, STATUT_LOT_BADGE } from 'core/structure/lot-labels';
import { EMPLACEMENT_LABELS } from 'core/structure/emplacement-labels';
import { TYPE_MOUVEMENT_LABELS } from 'core/structure/mouvement-stock-labels';
import { joursAvantPeremption, classeBandeauPeremption } from 'core/structure/peremption';
import { Lot, ProduitLot } from 'core/types/Lot';
import { MouvementStock } from 'core/types/MouvementStock';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';

const LIMITE_PAR_PAGE_DEFAUT = 10;

/** Catégorie visuelle d'un mouvement dans la timeline — distincte de son `type` métier : un ajustement reste "ajustement" quel que soit son signe, les autres suivent simplement le signe de la quantité. */
type CategorieMouvement = 'entree' | 'sortie' | 'ajustement';

@Component({
  selector: 'app-lot-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, PaginationComponent],
  templateUrl: './lot-detail.component.html',
  styleUrl: './lot-detail.component.scss',
})
export class LotDetailComponent {
  private readonly lotService = inject(LotService);
  private readonly mouvementService = inject(MouvementStockService);
  private readonly route = inject(ActivatedRoute);

  readonly statutLabels = STATUT_LOT_LABELS;
  readonly statutBadge = STATUT_LOT_BADGE;
  readonly emplacementLabels = EMPLACEMENT_LABELS;
  readonly typeMouvementLabels = TYPE_MOUVEMENT_LABELS;

  readonly lot = signal<Lot | null>(null);
  readonly mouvements = signal<MouvementStock[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly totalMouvements = signal(0);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.chargerLot();
    this.chargerMouvements();
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.chargerMouvements();
  }

  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.page.set(1);
    this.chargerMouvements();
  }

  produitDe(lot: Lot): ProduitLot {
    return lot.produit as ProduitLot;
  }

  nomFournisseur(lot: Lot): string {
    if (!lot.fournisseur) return '—';
    return typeof lot.fournisseur === 'string' ? lot.fournisseur : lot.fournisseur.raisonSociale;
  }

  nomUtilisateur(mouvement: MouvementStock): string {
    return typeof mouvement.utilisateur === 'string' ? mouvement.utilisateur : mouvement.utilisateur.name;
  }

  joursAvantPeremption(lot: Lot): number | null {
    return joursAvantPeremption(lot.datePeremption);
  }

  classeBandeauPeremption(jours: number | null): 'ok' | 'warning' | 'danger' | null {
    return classeBandeauPeremption(jours);
  }

  categorieMouvement(mouvement: MouvementStock): CategorieMouvement {
    if (mouvement.type === 'ajustement_inventaire') return 'ajustement';
    return mouvement.quantite > 0 ? 'entree' : 'sortie';
  }

  clePeremption(jours: number): string {
    return jours < 0 ? 'STOCK_LOTS.LOTS.DETAIL.PEREMPTION_DEPUIS' : 'STOCK_LOTS.LOTS.DETAIL.PEREMPTION_DANS';
  }

  joursAffiches(jours: number): number {
    return Math.abs(jours);
  }

  /** Lien vers le document d'origine du mouvement, quand on sait le résoudre (CommandeFournisseur ou Vente à ce jour). */
  lienDocument(mouvement: MouvementStock): string[] | null {
    if (mouvement.documentType === 'CommandeFournisseur' && mouvement.documentId) {
      return ['/approvisionnement/commandes', mouvement.documentId];
    }
    if (mouvement.documentType === 'Vente' && mouvement.documentId) {
      return ['/vente-caisse/ventes', mouvement.documentId];
    }
    return null;
  }

  private chargerLot(): void {
    this.loading.set(true);
    this.error.set(null);

    this.lotService.get(this.id).subscribe({
      next: (lot) => {
        this.lot.set(lot);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  private chargerMouvements(): void {
    this.mouvementService.listPagine({ lot: this.id, page: this.page(), limite: this.limite() }).subscribe({
      next: ({ items, total }) => {
        this.mouvements.set(items);
        this.totalMouvements.set(total);
        this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
      },
      error: () => this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT'),
    });
  }
}
