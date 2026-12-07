import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LotService } from 'services/stock-lots/lot.service';
import { MouvementStockService } from 'services/stock-lots/mouvement-stock.service';
import { STATUT_LOT_LABELS, STATUT_LOT_BADGE } from 'core/structure/lot-labels';
import { EMPLACEMENT_LABELS } from 'core/structure/emplacement-labels';
import { TYPE_MOUVEMENT_LABELS } from 'core/structure/mouvement-stock-labels';
import { Lot, ProduitLot } from 'core/types/Lot';
import { MouvementStock } from 'core/types/MouvementStock';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';

@Component({
  selector: 'app-lot-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent],
  templateUrl: './lot-detail.component.html',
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

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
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

  /** Lien vers le document d'origine du mouvement, quand on sait le résoudre (seul CommandeFournisseur existe à ce jour). */
  lienDocument(mouvement: MouvementStock): string[] | null {
    if (mouvement.documentType === 'CommandeFournisseur' && mouvement.documentId) {
      return ['/approvisionnement/commandes', mouvement.documentId];
    }
    return null;
  }

  private charger(): void {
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

    this.mouvementService.list({ lot: this.id }).subscribe({
      next: (mouvements) => this.mouvements.set(mouvements),
      error: () => this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT'),
    });
  }
}
