import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MatDialog } from '@angular/material/dialog';
import { OrdonnanceFormComponent } from '../ordonnance-form/ordonnance-form.component';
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
  styleUrls: ['../../../shared/styles/ecrans.scss', './ordonnance-list.component.scss'],
})
export class OrdonnanceListComponent {
  private readonly ordonnanceService = inject(OrdonnanceService);

  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly etats = ['', 'ouverte', 'soldee'] as const;
  /** Nombre d'ordonnances par statut, avec les autres filtres en cours. */
  readonly nombres = signal<Record<string, number>>({});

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

  filtrerStatut(statut: string): void {
    this.filtreStatut = statut;
    this.rechercher();
  }

  nouvelle(): void {
    this.dialog
      .open(OrdonnanceFormComponent, { width: '860px', maxWidth: '96vw', autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe((ordonnance?: Ordonnance) => {
        if (ordonnance) this.router.navigate(['/ordonnances', ordonnance._id]);
      });
  }

  progres(o: Ordonnance): number {
    const prescrit = o.lignes.reduce((s, l) => s + l.quantitePrescrite, 0);
    const reste = o.lignes.reduce((s, l) => s + l.resteADelivrer, 0);
    return prescrit ? Math.round(((prescrit - reste) / prescrit) * 100) : 0;
  }

  private compter(): void {
    for (const etat of this.etats) {
      this.ordonnanceService
        .listPagine({
          patient: this.recherchePatient || undefined,
          statut: etat || undefined,
          dateDebut: this.filtreDateDebut || undefined,
          dateFin: this.filtreDateFin || undefined,
          page: 1,
          limite: 1,
        })
        .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [etat]: total })));
    }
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
    this.compter();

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
