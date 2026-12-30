import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from 'services/core/auth.service';
import { InventaireService } from 'services/stock-lots/inventaire.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { InventaireResume } from 'core/types/Inventaire';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-inventaire-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './inventaire-list.component.html',
  styleUrls: ['../../../../shared/styles/ecrans.scss'],
})
export class InventaireListComponent {
  private readonly authService = inject(AuthService);
  private readonly inventaireService = inject(InventaireService);

  readonly inventaires = signal<InventaireResume[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  filtreDateDebut = '';
  filtreDateFin = '';
  filtreAvecEcarts = false;

  /** Nombre de comptages (tous / avec écarts) sur la période choisie. */
  readonly nombres = signal<Record<string, number>>({});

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

  filtrerEcarts(avecEcarts: boolean): void {
    this.filtreAvecEcarts = avecEcarts;
    this.rechercher();
  }

  private compter(): void {
    for (const avecEcarts of [false, true]) {
      this.inventaireService
        .listPagine({
          dateDebut: this.filtreDateDebut || undefined,
          dateFin: this.filtreDateFin || undefined,
          avecEcarts: avecEcarts || undefined,
          page: 1,
          limite: 1,
        })
        .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [avecEcarts ? 'ecarts' : 'tous']: total })));
    }
  }

  peutCompter(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.STOCK_LOTS, 'ecriture');
  }

  nomUtilisateur(inventaire: InventaireResume): string {
    return typeof inventaire.utilisateur === 'string' ? inventaire.utilisateur : inventaire.utilisateur.name;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.compter();

    this.inventaireService
      .listPagine({
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        avecEcarts: this.filtreAvecEcarts || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.inventaires.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('STOCK_LOTS.INVENTAIRES.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }
}
