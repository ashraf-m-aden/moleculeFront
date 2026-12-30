import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { ProduitService } from 'services/referentiel/produit.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { FeedbackService } from 'services/core/feedback.service';
import { ProduitInput } from 'core/types/Produit';
import { Fournisseur } from 'core/types/Fournisseur';
import { RAYON_OPTIONS, RAYON_LABELS, LISTE_REGLEMENTAIRE_OPTIONS, LISTE_REGLEMENTAIRE_LABELS } from 'core/structure/produit-labels';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

function modeleVide(): ProduitInput {
  return {
    nom: '',
    dci: '',
    dosage: '',
    formeGalenique: '',
    conditionnement: '',
    uniteAchat: '',
    uniteStock: '',
    uniteDelivrance: '',
    facteurConversion: 1,
    codeBarre: '',
    codeInterne: '',
    classeTherapeutique: '',
    rayon: 'medicament',
    groupeGenerique: '',
    ordonnanceObligatoire: false,
    listeReglementaire: 'hors_liste',
    renouvellementAutorise: true,
    chaineDuFroid: false,
    conditionsConservation: '',
    prixAchatHT: undefined,
    coefficient: undefined,
    prixVenteTTC: undefined,
    tauxTVA: 0,
    stockMinimum: 0,
    stockMaximum: undefined,
    quantiteReassort: undefined,
    fournisseurPrefere: null,
    indispensable: false,
  };
}

/** Les 6 sections du formulaire — voir produit-form.component.html pour le rail de navigation qui s'appuie dessus. */
type SectionId = 'identification' | 'classement' | 'reglementaire' | 'conservation' | 'economie' | 'gestion';

@Component({
  selector: 'app-produit-form',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './produit-form.component.html',
  styleUrls: ['../../../../shared/styles/ecrans.scss', './produit-form.component.scss'],
})
export class ProduitFormComponent {
  private readonly produitService = inject(ProduitService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialogRef = inject(MatDialogRef<ProduitFormComponent>);
  private readonly donnees = inject<{ id?: string } | null>(MAT_DIALOG_DATA);

  readonly rayonOptions = RAYON_OPTIONS;
  readonly rayonLabels = RAYON_LABELS;
  readonly listeOptions = LISTE_REGLEMENTAIRE_OPTIONS;
  readonly listeLabels = LISTE_REGLEMENTAIRE_LABELS;

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly sectionActive = signal<SectionId>('identification');

  idEdition: string | null = null;
  modele: ProduitInput = modeleVide();

  constructor() {
    this.fournisseurService.list().subscribe((fournisseurs) => this.fournisseurs.set(fournisseurs));

    const id = this.donnees?.id;
    if (id) {
      this.idEdition = id;
      this.loading.set(true);

      this.produitService.get(id).subscribe({
        next: (produit) => {
          this.modele = produit;
          this.loading.set(false);
        },
        error: () => {
          this.error.set('REFERENTIEL.PRODUITS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
    }
  }

  activerSection(section: SectionId): void {
    this.sectionActive.set(section);
  }

  /** Sous-titre mono sous le nom (code interne · dosage · forme galénique) — omet les parties vides, jamais de séparateur orphelin. */
  sousTitreIdentite(): string {
    return [this.modele.codeInterne, this.modele.dosage, this.modele.formeGalenique].filter((v) => !!v).join(' · ');
  }

  classeChipListe(): string {
    if (this.modele.listeReglementaire === 'stupefiant') return 'badge--danger';
    if (this.modele.listeReglementaire === 'liste_I' || this.modele.listeReglementaire === 'liste_II') return 'badge--warning';
    return 'badge--muted';
  }

  /** Repère de calcul affiché en section Économie — jamais utilisé pour écraser le prix de vente saisi, juste une aide visuelle. */
  prixSuggere(): number | null {
    if (!this.modele.prixAchatHT || !this.modele.coefficient) return null;
    return Math.round(this.modele.prixAchatHT * this.modele.coefficient * 100) / 100;
  }

  fermer(): void {
    this.dialogRef.close();
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    const requete = this.idEdition
      ? this.produitService.update(this.idEdition, this.modele)
      : this.produitService.create(this.modele);

    requete.subscribe({
      next: () => {
        this.feedback.succes(this.idEdition ? 'REFERENTIEL.PRODUITS.FORM.SUCCES_MODIFICATION' : 'REFERENTIEL.PRODUITS.FORM.SUCCES_CREATION');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'REFERENTIEL.PRODUITS.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
