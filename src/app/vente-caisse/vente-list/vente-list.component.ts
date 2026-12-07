import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { VenteService } from 'services/vente-caisse/vente.service';
import { Vente, ProduitLigneVente } from 'core/types/Vente';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-vente-list',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent],
  templateUrl: './vente-list.component.html',
})
export class VenteListComponent {
  private readonly venteService = inject(VenteService);

  readonly ventes = signal<Vente[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);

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

  nomUtilisateur(vente: Vente): string {
    return typeof vente.utilisateur === 'string' ? vente.utilisateur : vente.utilisateur.name;
  }

  nomsProduits(vente: Vente): string {
    return vente.lignes
      .map((l) => (typeof l.produit === 'string' ? l.produit : (l.produit as ProduitLigneVente).nom))
      .join(', ');
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.venteService.listPagine({ page: this.page(), limite: this.limite() }).subscribe({
      next: ({ items, total }) => {
        this.ventes.set(items);
        this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('VENTE_CAISSE.VENTES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
