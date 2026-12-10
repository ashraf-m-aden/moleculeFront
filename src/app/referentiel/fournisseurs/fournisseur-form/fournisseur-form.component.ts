import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { FeedbackService } from 'services/core/feedback.service';
import { FournisseurInput } from 'core/types/Fournisseur';
import { TYPE_FOURNISSEUR_OPTIONS } from 'core/structure/fournisseur-labels';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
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
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './fournisseur-form.component.html',
})
export class FournisseurFormComponent {
  private readonly fournisseurService = inject(FournisseurService);
  private readonly feedback = inject(FeedbackService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly typeOptions = TYPE_FOURNISSEUR_OPTIONS;

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  idEdition: string | null = null;
  modele: FournisseurInput = modeleVide();

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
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

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    const requete = this.idEdition
      ? this.fournisseurService.update(this.idEdition, this.modele)
      : this.fournisseurService.create(this.modele);

    requete.subscribe({
      next: () => {
        this.feedback.succes(this.idEdition ? 'REFERENTIEL.FOURNISSEURS.FORM.SUCCES_MODIFICATION' : 'REFERENTIEL.FOURNISSEURS.FORM.SUCCES_CREATION');
        this.router.navigate(['/referentiel/fournisseurs']);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'REFERENTIEL.FOURNISSEURS.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
