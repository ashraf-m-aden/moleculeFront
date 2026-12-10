import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { OrdonnanceService } from 'services/ordonnances/ordonnance.service';
import { STATUT_ORDONNANCE_LABELS, STATUT_ORDONNANCE_BADGE, STATUT_ORDONNANCE_OPTIONS } from 'core/structure/ordonnance-labels';
import { Ordonnance, StatutOrdonnance } from 'core/types/Ordonnance';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-ordonnance-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './ordonnance-list.component.html',
})
export class OrdonnanceListComponent {
  private readonly ordonnanceService = inject(OrdonnanceService);

  readonly statutLabels = STATUT_ORDONNANCE_LABELS;
  readonly statutBadge = STATUT_ORDONNANCE_BADGE;
  readonly statutOptions = STATUT_ORDONNANCE_OPTIONS;

  readonly ordonnances = signal<Ordonnance[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);

  recherchePatient = '';
  filtreStatut = '';
  filtreDateDebut = '';
  filtreDateFin = '';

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

  nomProduit(ligne: Ordonnance['lignes'][number]): string {
    return typeof ligne.produitPrescrit === 'string' ? ligne.produitPrescrit : ligne.produitPrescrit.nom;
  }

  nomUtilisateur(ordonnance: Ordonnance): string {
    return typeof ordonnance.utilisateurCreation === 'string' ? ordonnance.utilisateurCreation : ordonnance.utilisateurCreation.name;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.ordonnanceService
      .listPagine({
        patient: this.recherchePatient || undefined,
        statut: (this.filtreStatut as StatutOrdonnance) || undefined,
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.ordonnances.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('ORDONNANCES.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }
}
