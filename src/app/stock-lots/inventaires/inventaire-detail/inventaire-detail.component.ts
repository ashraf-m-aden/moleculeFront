import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { InventaireService } from 'services/stock-lots/inventaire.service';
import { Inventaire, LigneInventaire } from 'core/types/Inventaire';
import { ProduitLot } from 'core/types/Lot';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';

@Component({
  selector: 'app-inventaire-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent],
  templateUrl: './inventaire-detail.component.html',
  styleUrl: './inventaire-detail.component.scss',
})
export class InventaireDetailComponent {
  private readonly inventaireService = inject(InventaireService);
  private readonly route = inject(ActivatedRoute);

  readonly inventaire = signal<Inventaire | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
  }

  nomUtilisateur(inventaire: Inventaire): string {
    return typeof inventaire.utilisateur === 'string' ? inventaire.utilisateur : inventaire.utilisateur.name;
  }

  nomProduit(ligne: LigneInventaire): string {
    if (!ligne.produit) return ligne.texteProduit;
    return typeof ligne.produit === 'string' ? ligne.texteProduit : (ligne.produit as ProduitLot).nom;
  }

  lienLot(ligne: LigneInventaire): string[] | null {
    if (!ligne.lot) return null;
    const idLot = typeof ligne.lot === 'string' ? ligne.lot : ligne.lot._id;
    return ['/stock-lots/lots', idLot];
  }

  /** Badge distinct selon que la ligne soit conforme, en écart, ou pas rapprochée (produit/lot inconnu du système). */
  classeBadgeEcart(ligne: LigneInventaire): string {
    if (!ligne.lot) return 'badge--danger';
    return ligne.ecart === 0 ? 'badge--success' : 'badge--warning';
  }

  /** Non rapprochée = lot non reconnu par le système (ligne.lot null) — distinct d'un simple écart numérique, voir metier-officine.md §6.4 ("souvent une erreur de saisie"). */
  estNonRapprochee(ligne: LigneInventaire): boolean {
    return !ligne.lot;
  }

  nombreEcarts(inventaire: Inventaire): number {
    return inventaire.lignes.filter((l) => l.ecart !== 0 || this.estNonRapprochee(l)).length;
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.inventaireService.get(this.id).subscribe({
      next: (inventaire) => {
        this.inventaire.set(inventaire);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.INVENTAIRES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
