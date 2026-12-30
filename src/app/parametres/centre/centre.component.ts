import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ParametreService } from 'services/parametres/parametre.service';
import { FeedbackService } from 'services/core/feedback.service';
import { Logo, MAX_LOGO_BYTES, MIME_LOGO_AUTORISES } from 'core/types/Parametre';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

// Identité de l'officine — nom/adresse/téléphone + logo. Logo en base64
// stocké tel quel côté backend (même pattern que Totalis branding.service.ts,
// voir CLAUDE.md § "Mon profil & Paramètres") : molecule-plus-back n'a
// aucune dépendance d'upload, inutile d'en ajouter une pour si peu.
@Component({
  selector: 'app-centre',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './centre.component.html',
  styleUrl: './centre.component.scss',
})
export class CentreComponent {
  private readonly parametreService = inject(ParametreService);
  private readonly feedback = inject(FeedbackService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly logo = signal<Logo | null>(null);

  pharmacieNom = '';
  pharmacieAdresse = '';
  pharmacieTelephone = '';
  nif = '';
  banqueNom = '';
  banqueCompte = '';

  constructor() {
    this.parametreService.get().subscribe({
      next: (parametre) => {
        this.pharmacieNom = parametre.pharmacieNom;
        this.pharmacieAdresse = parametre.pharmacieAdresse;
        this.pharmacieTelephone = parametre.pharmacieTelephone;
        this.logo.set(parametre.logo);
        this.nif = parametre.nif ?? '';
        this.banqueNom = parametre.banqueNom ?? '';
        this.banqueCompte = parametre.banqueCompte ?? '';
        this.loading.set(false);
      },
      error: () => {
        this.error.set('PARAMETRES.CENTRE.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  surFichierLogo(event: Event): void {
    const fichier = (event.target as HTMLInputElement).files?.[0];
    if (!fichier) return;

    if (!MIME_LOGO_AUTORISES.includes(fichier.type)) {
      this.error.set('PARAMETRES.CENTRE.LOGO_FORMAT_INVALIDE');
      return;
    }
    if (fichier.size > MAX_LOGO_BYTES) {
      this.error.set('PARAMETRES.CENTRE.LOGO_TROP_LOURD');
      return;
    }

    this.error.set(null);
    const lecteur = new FileReader();
    lecteur.onload = () => {
      this.logo.set({ data: lecteur.result as string, mimeType: fichier.type, sizeBytes: fichier.size });
    };
    lecteur.readAsDataURL(fichier);
  }

  supprimerLogo(): void {
    this.logo.set(null);
  }

  enregistrer(): void {
    this.saving.set(true);
    this.error.set(null);

    this.parametreService
      .update({
        pharmacieNom: this.pharmacieNom,
        pharmacieAdresse: this.pharmacieAdresse,
        pharmacieTelephone: this.pharmacieTelephone,
        logo: this.logo(),
        nif: this.nif,
        banqueNom: this.banqueNom,
        banqueCompte: this.banqueCompte,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.feedback.succes('PARAMETRES.CENTRE.SUCCES');
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err?.error?.error ?? 'PARAMETRES.CENTRE.ERREUR_ENREGISTREMENT');
        },
      });
  }
}
