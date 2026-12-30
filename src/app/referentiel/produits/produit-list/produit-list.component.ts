import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { ProduitFormComponent } from '../produit-form/produit-form.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProduitService } from 'services/referentiel/produit.service';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { RAYON_LABELS, RAYON_OPTIONS, LISTE_REGLEMENTAIRE_OPTIONS } from 'core/structure/produit-labels';
import { Produit } from 'core/types/Produit';
import { RapportImport } from 'core/types/Import';
import { CsvImportComponent } from 'shared/csv-import/csv-import.component';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ConfirmService } from 'shared/confirm/confirm.service';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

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
  imports: [CommonModule, FormsModule, TranslateModule, CsvImportComponent, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './produit-list.component.html',
  styleUrls: ['../../../../shared/styles/ecrans.scss', './produit-list.component.scss'],
})
export class ProduitListComponent {
  private readonly produitService = inject(ProduitService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly confirmService = inject(ConfirmService);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly rayonLabels = RAYON_LABELS;
  readonly rayonOptions = RAYON_OPTIONS;
  readonly listeOptions = LISTE_REGLEMENTAIRE_OPTIONS;
  readonly colonnesModeleImport = COLONNES_MODELE_PRODUITS;

  readonly produits = signal<Produit[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly important = signal(false);
  readonly rapportImport = signal<RapportImport | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  recherche = '';
  /** Nombre de produits par raccourci, sans les autres filtres. */
  readonly nombres = signal<{ tous?: number; ordonnance?: number; indispensable?: number }>({});
  filtreRayon = '';
  filtreListe = '';
  filtreOrdonnance = false;
  filtreIndispensable = false;

  constructor() {
    this.charger();
    // Arrivée directe sur /nouveau ou /:id : la liste ouvre le dialogue.
    const id = this.route.snapshot.paramMap.get('id') ?? undefined;
    if (id || this.route.snapshot.url.at(-1)?.path === 'nouveau') this.ouvrir(id);
  }

  ouvrir(id?: string): void {
    this.dialog
      .open(ProduitFormComponent, { data: { id }, width: '1100px', maxWidth: '96vw', autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe((enregistre) => {
        if (this.route.snapshot.paramMap.has('id') || this.route.snapshot.url.at(-1)?.path === 'nouveau') {
          this.router.navigate(['/referentiel/produits']);
        } else if (enregistre) {
          this.charger();
        }
      });
  }

  raccourci(quoi: 'tous' | 'ordonnance' | 'indispensable'): void {
    this.filtreOrdonnance = quoi === 'ordonnance';
    this.filtreIndispensable = quoi === 'indispensable';
    this.rechercher();
  }

  private compter(): void {
    for (const [cle, filtre] of [
      ['tous', {}],
      ['ordonnance', { ordonnanceObligatoire: true }],
      ['indispensable', { indispensable: true }],
    ] as const) {
      this.produitService.listPagine({ ...filtre, page: 1, limite: 1 }).subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [cle]: total })));
    }
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.charger();
  }

  /** Changer la taille de page revient toujours à la page 1 — la page courante n'a plus de sens avec un découpage différent. */
  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.page.set(1);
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

  /** Relance toujours depuis la page 1 — une recherche qui change le résultat ne doit pas rester sur une page devenue hors limites. */
  rechercher(): void {
    this.page.set(1);
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.compter();

    this.produitService
      .listPagine({
        q: this.recherche || undefined,
        rayon: this.filtreRayon || undefined,
        listeReglementaire: this.filtreListe || undefined,
        ordonnanceObligatoire: this.filtreOrdonnance || undefined,
        indispensable: this.filtreIndispensable || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.produits.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('REFERENTIEL.PRODUITS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }

  basculerActivation(produit: Produit): void {
    if (!produit.enabled) {
      this.produitService.enable(produit._id).subscribe(() => this.charger());
      return;
    }
    this.confirmService
      .demander({ message: this.translate.instant('REFERENTIEL.PRODUITS.CONFIRM_DESACTIVATION', { nom: produit.nom }), danger: true })
      .subscribe((ok) => {
        if (ok) this.produitService.disable(produit._id).subscribe(() => this.charger());
      });
  }

  surFichierCsv(csv: string): void {
    this.important.set(true);
    this.rapportImport.set(null);

    this.produitService.importer(csv).subscribe({
      next: (rapport) => {
        this.rapportImport.set(rapport);
        this.important.set(false);
        this.page.set(1);
        this.charger();
      },
      error: () => {
        this.error.set('REFERENTIEL.PRODUITS.ERREUR_IMPORT');
        this.important.set(false);
      },
    });
  }
}
