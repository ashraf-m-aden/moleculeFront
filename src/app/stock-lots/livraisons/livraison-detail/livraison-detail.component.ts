import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LivraisonService } from 'services/stock-lots/livraison.service';
import { EMPLACEMENT_LABELS } from 'core/structure/emplacement-labels';
import { joursAvantPeremption, classeBadgePeremption } from 'core/structure/peremption';
import { Livraison, LigneLivraison } from 'core/types/Livraison';
import { ProduitLot } from 'core/types/Lot';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';

@Component({
  selector: 'app-livraison-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent],
  templateUrl: './livraison-detail.component.html',
  styleUrl: './livraison-detail.component.scss',
})
export class LivraisonDetailComponent {
  private readonly livraisonService = inject(LivraisonService);
  private readonly route = inject(ActivatedRoute);

  readonly emplacementLabels = EMPLACEMENT_LABELS;

  readonly livraison = signal<Livraison | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
  }

  nomFournisseur(livraison: Livraison): string {
    return typeof livraison.fournisseur === 'string' ? livraison.fournisseur : livraison.fournisseur.raisonSociale;
  }

  nomUtilisateur(livraison: Livraison): string {
    return typeof livraison.utilisateur === 'string' ? livraison.utilisateur : livraison.utilisateur.name;
  }

  produitDe(ligne: LigneLivraison): ProduitLot {
    return ligne.produit as ProduitLot;
  }

  /** Classe de badge de proximité de péremption — même paliers/logique que `lot-list`/`lot-detail`. */
  classeBadgePeremption(ligne: LigneLivraison): string | null {
    return classeBadgePeremption(joursAvantPeremption(ligne.datePeremption));
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.livraisonService.get(this.id).subscribe({
      next: (livraison) => {
        this.livraison.set(livraison);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.LIVRAISONS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
