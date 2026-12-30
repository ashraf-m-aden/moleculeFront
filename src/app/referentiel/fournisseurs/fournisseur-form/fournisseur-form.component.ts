import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { FeedbackService } from 'services/core/feedback.service';
import { FournisseurInput } from 'core/types/Fournisseur';
import { TYPE_FOURNISSEUR_OPTIONS } from 'core/structure/fournisseur-labels';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

function modeleVide(): FournisseurInput {
  return {
    raisonSociale: '',
    type: 'grossiste_repartiteur',
    contactNom: '',
    contactEmail: '',
    contactTelephone: '',
    delaiLivraisonMoyenJours: undefined,
    conditionsPaiement: '',
    remisesNegociees: '',
    notes: '',
  };
}

@Component({
  selector: 'app-fournisseur-form',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './fournisseur-form.component.html',
  styleUrls: ['../../../../shared/styles/ecrans.scss'],
})
export class FournisseurFormComponent {
  private readonly fournisseurService = inject(FournisseurService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialogRef = inject(MatDialogRef<FournisseurFormComponent>);
  private readonly donnees = inject<{ id?: string } | null>(MAT_DIALOG_DATA);

  readonly typeOptions = TYPE_FOURNISSEUR_OPTIONS;

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  idEdition: string | null = null;
  modele: FournisseurInput = modeleVide();

  constructor() {
    const id = this.donnees?.id;
    if (id) {
      this.idEdition = id;
      this.loading.set(true);

      this.fournisseurService.get(id).subscribe({
        next: (fournisseur) => {
          this.modele = fournisseur;
          this.loading.set(false);
        },
        error: () => {
          this.error.set('REFERENTIEL.FOURNISSEURS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
    }
  }

  fermer(): void {
    this.dialogRef.close();
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    const requete = this.idEdition
      ? this.fournisseurService.update(this.idEdition, this.modele)
      : this.fournisseurService.create(this.modele);

    requete.subscribe({
      next: () => {
        this.feedback.succes(this.idEdition ? 'REFERENTIEL.FOURNISSEURS.FORM.SUCCES_MODIFICATION' : 'REFERENTIEL.FOURNISSEURS.FORM.SUCCES_CREATION');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'REFERENTIEL.FOURNISSEURS.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
