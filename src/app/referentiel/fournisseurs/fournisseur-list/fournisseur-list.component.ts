import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { TYPE_FOURNISSEUR_LABELS } from 'core/structure/fournisseur-labels';
import { Fournisseur } from 'core/types/Fournisseur';
import { RapportImport } from 'core/types/Import';
import { CsvImportComponent } from 'shared/csv-import/csv-import.component';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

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
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, CsvImportComponent, AideBoutonComponent],
  templateUrl: './fournisseur-list.component.html',
})
export class FournisseurListComponent {
  private readonly fournisseurService = inject(FournisseurService);
  private readonly authService = inject(AuthService);

  readonly typeLabels = TYPE_FOURNISSEUR_LABELS;
  readonly colonnesModeleImport = COLONNES_MODELE_FOURNISSEURS;

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly important = signal(false);
  readonly rapportImport = signal<RapportImport | null>(null);
  recherche = '';

  constructor() {
    this.charger();
  }

  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.REFERENTIEL, 'ecriture');
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.fournisseurService.list({ q: this.recherche || undefined }).subscribe({
      next: (fournisseurs) => {
        this.fournisseurs.set(fournisseurs);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('REFERENTIEL.FOURNISSEURS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  basculerActivation(fournisseur: Fournisseur): void {
    const requete = fournisseur.enabled
      ? this.fournisseurService.disable(fournisseur._id)
      : this.fournisseurService.enable(fournisseur._id);
    requete.subscribe(() => this.charger());
  }

  surFichierCsv(csv: string): void {
    this.important.set(true);
    this.rapportImport.set(null);

    this.fournisseurService.importer(csv).subscribe({
      next: (rapport) => {
        this.rapportImport.set(rapport);
        this.important.set(false);
        this.charger();
      },
      error: () => {
        this.error.set('REFERENTIEL.FOURNISSEURS.ERREUR_IMPORT');
        this.important.set(false);
      },
    });
  }
}
