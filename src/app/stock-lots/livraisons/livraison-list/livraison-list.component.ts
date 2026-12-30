import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LivraisonService } from 'services/stock-lots/livraison.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { jourLocal } from 'core/structure/jour';
import { Livraison } from 'core/types/Livraison';
import { Fournisseur } from 'core/types/Fournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-livraison-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './livraison-list.component.html',
  styleUrls: ['../../../../shared/styles/ecrans.scss'],
})
export class LivraisonListComponent {
  private readonly livraisonService = inject(LivraisonService);
  private readonly fournisseurService = inject(FournisseurService);

  readonly livraisons = signal<Livraison[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  filtreFournisseur = '';
  filtreDateDebut = '';
  filtreDateFin = '';

  readonly periodes = [
    { cle: 'toutes', debut: '' },
    { cle: 'aujourdhui', debut: jourLocal() },
    { cle: 'semaine', debut: jourLocal(6) },
    { cle: 'mois', debut: jourLocal(29) },
  ];
  /** Nombre de livraisons par période, avec le fournisseur choisi. */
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

  periodeActive(debut: string): boolean {
    return this.filtreDateDebut === debut && !this.filtreDateFin;
  }

  filtrerPeriode(debut: string): void {
    this.filtreDateDebut = debut;
    this.filtreDateFin = '';
    this.rechercher();
  }

  unites(livraison: Livraison): number {
    return livraison.lots.reduce((s, l) => s + l.quantite, 0);
  }

  valeur(livraison: Livraison): number {
    return livraison.lots.reduce((s, l) => s + l.quantite * l.prixAchatReel, 0);
  }

  nomFournisseur(livraison: Livraison): string {
    return typeof livraison.fournisseur === 'string' ? livraison.fournisseur : livraison.fournisseur.raisonSociale;
  }

  nomUtilisateur(livraison: Livraison): string {
    return typeof livraison.utilisateur === 'string' ? livraison.utilisateur : livraison.utilisateur.name;
  }

  private compter(): void {
    for (const periode of this.periodes) {
      this.livraisonService
        .listPagine({ fournisseur: this.filtreFournisseur || undefined, dateDebut: periode.debut || undefined, page: 1, limite: 1 })
        .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [periode.cle]: total })));
    }
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.compter();

    this.livraisonService
      .listPagine({
        fournisseur: this.filtreFournisseur || undefined,
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.livraisons.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('STOCK_LOTS.LIVRAISONS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }
}
