import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ProduitService } from 'services/referentiel/produit.service';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { RAYON_LABELS } from 'core/structure/produit-labels';
import { Produit } from 'core/types/Produit';
import { RapportImport } from 'core/types/Import';
import { CsvImportComponent } from 'shared/csv-import/csv-import.component';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

// Mêmes noms de colonnes que CHAMPS_TEXTE_PRODUIT/CHAMPS_NUMERIQUES_PRODUIT/
// CHAMPS_BOOLEENS_PRODUIT dans molecule-plus-back/app/routes/produit.js —
// si l'un des deux change, l'autre doit suivre.
const COLONNES_MODELE_PRODUITS = [
  'nom',
  'dci',
  'dosage',
  'formeGalenique',
  'conditionnement',
  'uniteAchat',
  'uniteStock',
  'uniteDelivrance',
  'facteurConversion',
  'codeBarre',
  'codeInterne',
  'classeTherapeutique',
  'rayon',
  'groupeGenerique',
  'ordonnanceObligatoire',
  'listeReglementaire',
  'renouvellementAutorise',
  'chaineDuFroid',
  'conditionsConservation',
  'prixAchatHT',
  'coefficient',
  'prixVenteTTC',
  'tauxTVA',
  'stockMinimum',
  'stockMaximum',
  'quantiteReassort',
  'indispensable',
];

@Component({
  selector: 'app-produit-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, CsvImportComponent, AideBoutonComponent],
  templateUrl: './produit-list.component.html',
})
export class ProduitListComponent {
  private readonly produitService = inject(ProduitService);
  private readonly authService = inject(AuthService);

  readonly rayonLabels = RAYON_LABELS;
  readonly colonnesModeleImport = COLONNES_MODELE_PRODUITS;

  readonly produits = signal<Produit[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly important = signal(false);
  readonly rapportImport = signal<RapportImport | null>(null);
  recherche = '';

  constructor() {
    this.charger();
  }

  /**
   * Bouton « Nouveau produit » / actions de modification masqués pour les
   * rôles lecture-seule (Caissier, Magasinier, Comptable...) — ça ne remplace
   * pas le guard d'écriture déjà posé sur les routes de formulaire, ça évite
   * juste de proposer une action qui serait refusée à la navigation.
   */
  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.REFERENTIEL, 'ecriture');
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.produitService.list({ q: this.recherche || undefined }).subscribe({
      next: (produits) => {
        this.produits.set(produits);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('REFERENTIEL.PRODUITS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  basculerActivation(produit: Produit): void {
    const requete = produit.enabled ? this.produitService.disable(produit._id) : this.produitService.enable(produit._id);
    requete.subscribe(() => this.charger());
  }

  surFichierCsv(csv: string): void {
    this.important.set(true);
    this.rapportImport.set(null);

    this.produitService.importer(csv).subscribe({
      next: (rapport) => {
        this.rapportImport.set(rapport);
        this.important.set(false);
        this.charger();
      },
      error: () => {
        this.error.set('REFERENTIEL.PRODUITS.ERREUR_IMPORT');
        this.important.set(false);
      },
    });
  }
}
