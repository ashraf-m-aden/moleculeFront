import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ParametreService } from 'services/parametres/parametre.service';
import { FeedbackService } from 'services/core/feedback.service';
import { ConfirmService } from 'shared/confirm/confirm.service';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

// Taux de TVA par défaut — pré-remplit seulement un NOUVEAU produit
// (molecule-plus-back/app/routes/produit.js), ne touche jamais les produits
// déjà créés tant que l'action séparée ci-dessous n'est pas déclenchée
// explicitement. Voir CLAUDE.md § "Mon profil & Paramètres" : "imposer
// globalement" admettait 3 lectures possibles, ce composant couvre les deux
// — le défaut (implicite, sur enregistrer()) et la réécriture en masse
// (explicite, sur appliquerATous(), confirmée avant de partir).
@Component({
  selector: 'app-fiscalite',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './fiscalite.component.html',
  styleUrl: './fiscalite.component.scss',
})
export class FiscaliteComponent {
  private readonly parametreService = inject(ParametreService);
  private readonly feedback = inject(FeedbackService);
  private readonly confirmService = inject(ConfirmService);
  private readonly translate = inject(TranslateService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly applying = signal(false);
  readonly error = signal<string | null>(null);
  readonly produitsModifies = signal<number | null>(null);

  tauxTVADefaut: number | null = 0;

  constructor() {
    this.parametreService.get().subscribe({
      next: (parametre) => {
        this.tauxTVADefaut = parametre.tauxTVADefaut;
        this.loading.set(false);
      },
      error: () => {
        this.error.set('PARAMETRES.FISCALITE.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  enregistrer(): void {
    this.saving.set(true);
    this.error.set(null);

    this.parametreService.update({ tauxTVADefaut: Number(this.tauxTVADefaut) }).subscribe({
      next: () => {
        this.saving.set(false);
        this.feedback.succes('PARAMETRES.FISCALITE.SUCCES');
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'PARAMETRES.FISCALITE.ERREUR_ENREGISTREMENT');
      },
    });
  }

  appliquerATous(): void {
    this.confirmService
      .demander({
        message: this.translate.instant('PARAMETRES.FISCALITE.CONFIRM_APPLIQUER', { taux: this.tauxTVADefaut }),
        danger: true,
      })
      .subscribe((ok) => {
        if (!ok) return;

        this.applying.set(true);
        this.error.set(null);
        this.produitsModifies.set(null);

        this.parametreService.appliquerTauxTVA().subscribe({
          next: ({ produitsModifies }) => {
            this.applying.set(false);
            this.produitsModifies.set(produitsModifies);
            this.feedback.succes('PARAMETRES.FISCALITE.SUCCES_APPLIQUE');
          },
          error: (err) => {
            this.applying.set(false);
            this.error.set(err?.error?.error ?? 'PARAMETRES.FISCALITE.ERREUR_APPLIQUER');
          },
        });
      });
  }
}
