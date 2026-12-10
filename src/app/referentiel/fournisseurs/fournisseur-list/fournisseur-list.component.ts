import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { TYPE_FOURNISSEUR_LABELS, TYPE_FOURNISSEUR_OPTIONS } from 'core/structure/fournisseur-labels';
import { Fournisseur } from 'core/types/Fournisseur';
import { RapportImport } from 'core/types/Import';
import { CsvImportComponent } from 'shared/csv-import/csv-import.component';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ConfirmService } from 'shared/confirm/confirm.service';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

// Mêmes noms de colonnes que CHAMPS_TEXTE_FOURNISSEUR dans
// molecule-plus-back/app/routes/fournisseur.js.
const COLONNES_MODELE_FOURNISSEURS = [
  'raisonSociale',
  'type',
  'contactNom',
  'contactEmail',
  'contactTelephone',
  'delaiLivraisonMoyenJours',
  'conditionsPaiement',
  'remisesNegociees',
  'notes',
];

@Component({
  selector: 'app-fournisseur-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, CsvImportComponent, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './fournisseur-list.component.html',
})
export class FournisseurListComponent {
  private readonly fournisseurService = inject(FournisseurService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly confirmService = inject(ConfirmService);

  readonly typeLabels = TYPE_FOURNISSEUR_LABELS;
  readonly typeOptions = TYPE_FOURNISSEUR_OPTIONS;
  readonly colonnesModeleImport = COLONNES_MODELE_FOURNISSEURS;

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly important = signal(false);
  readonly rapportImport = signal<RapportImport | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  recherche = '';
  filtreType = '';
  /** '' = tous, 'true' = actifs, 'false' = inactifs — converti en booléen avant l'appel au service. */
  filtreEnabled = '';

  constructor() {
    this.charger();
  }

  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.REFERENTIEL, 'ecriture');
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

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.fournisseurService
      .listPagine({
        q: this.recherche || undefined,
        type: this.filtreType || undefined,
        enabled: this.filtreEnabled === '' ? undefined : this.filtreEnabled === 'true',
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.fournisseurs.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('REFERENTIEL.FOURNISSEURS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }

  basculerActivation(fournisseur: Fournisseur): void {
    if (!fournisseur.enabled) {
      this.fournisseurService.enable(fournisseur._id).subscribe(() => this.charger());
      return;
    }
    this.confirmService
      .demander({
        message: this.translate.instant('REFERENTIEL.FOURNISSEURS.CONFIRM_DESACTIVATION', { nom: fournisseur.raisonSociale }),
        danger: true,
      })
      .subscribe((ok) => {
        if (ok) this.fournisseurService.disable(fournisseur._id).subscribe(() => this.charger());
      });
  }

  surFichierCsv(csv: string): void {
    this.important.set(true);
    this.rapportImport.set(null);

    this.fournisseurService.importer(csv).subscribe({
      next: (rapport) => {
        this.rapportImport.set(rapport);
        this.important.set(false);
        this.page.set(1);
        this.charger();
      },
      error: () => {
        this.error.set('REFERENTIEL.FOURNISSEURS.ERREUR_IMPORT');
        this.important.set(false);
      },
    });
  }
}
