import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LivraisonService } from 'services/stock-lots/livraison.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { Livraison } from 'core/types/Livraison';
import { Fournisseur } from 'core/types/Fournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

@Component({
  selector: 'app-livraison-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent],
  templateUrl: './livraison-list.component.html',
})
export class LivraisonListComponent {
  private readonly livraisonService = inject(LivraisonService);
  private readonly fournisseurService = inject(FournisseurService);

  readonly livraisons = signal<Livraison[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  filtreFournisseur = '';

  constructor() {
    this.fournisseurService.list().subscribe((fournisseurs) => this.fournisseurs.set(fournisseurs));
    this.charger();
  }

  nomFournisseur(livraison: Livraison): string {
    return typeof livraison.fournisseur === 'string' ? livraison.fournisseur : livraison.fournisseur.raisonSociale;
  }

  nomUtilisateur(livraison: Livraison): string {
    return typeof livraison.utilisateur === 'string' ? livraison.utilisateur : livraison.utilisateur.name;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.livraisonService.list({ fournisseur: this.filtreFournisseur || undefined }).subscribe({
      next: (livraisons) => {
        this.livraisons.set(livraisons);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.LIVRAISONS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
