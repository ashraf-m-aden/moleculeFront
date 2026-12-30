import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { VenteService } from 'services/vente-caisse/vente.service';
import { jourLocal } from 'core/structure/jour';
import { Vente, ProduitLigneVente } from 'core/types/Vente';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-vente-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './vente-list.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss'],
})
export class VenteListComponent {
  private readonly venteService = inject(VenteService);

  readonly ventes = signal<Vente[]>([]);
  readonly operateurs = signal<{ _id: string; name: string }[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  filtreStatut = '';
  filtreUtilisateur = '';
  filtreDateDebut = '';
  filtreDateFin = '';

  readonly periodes = [
    { cle: 'toutes', debut: '' },
    { cle: 'aujourdhui', debut: jourLocal() },
    { cle: 'semaine', debut: jourLocal(6) },
    { cle: 'mois', debut: jourLocal(29) },
  ];
  /** Nombre de ventes par tuile, avec l'opérateur choisi. */
  readonly nombres = signal<Record<string, number>>({});

  constructor() {
    this.venteService.listeOperateurs().subscribe((operateurs) => this.operateurs.set(operateurs));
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

  basculerAnnulees(): void {
    this.filtreStatut = this.filtreStatut === 'annulee' ? '' : 'annulee';
    this.rechercher();
  }

  nomUtilisateur(vente: Vente): string {
    return typeof vente.utilisateur === 'string' ? vente.utilisateur : vente.utilisateur.name;
  }

  /** Deux premiers noms, le reste résumé en « +n » pour garder une ligne lisible. */
  premiersProduits(vente: Vente): string {
    const noms = vente.lignes.map((l) => (typeof l.produit === 'string' ? l.produit : (l.produit as ProduitLigneVente).nom));
    return noms.slice(0, 2).join(', ') + (noms.length > 2 ? ` +${noms.length - 2}` : '');
  }

  articles(vente: Vente): number {
    return vente.lignes.reduce((s, l) => s + l.quantite, 0);
  }

  private compter(): void {
    const utilisateur = this.filtreUtilisateur || undefined;
    for (const periode of this.periodes) {
      this.venteService
        .listPagine({ utilisateur, statut: this.filtreStatut || undefined, dateDebut: periode.debut || undefined, page: 1, limite: 1 })
        .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [periode.cle]: total })));
    }
    this.venteService
      .listPagine({
        utilisateur,
        statut: 'annulee',
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        page: 1,
        limite: 1,
      })
      .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, annulees: total })));
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.compter();

    this.venteService
      .listPagine({
        statut: this.filtreStatut || undefined,
        utilisateur: this.filtreUtilisateur || undefined,
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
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
