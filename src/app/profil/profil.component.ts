import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from 'services/core/auth.service';
import { ProfilService } from 'services/core/profil.service';
import { FeedbackService } from 'services/core/feedback.service';
import { THEME_OPTIONS, Theme } from 'services/core/theme.service';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

// Libre-service : mot de passe, thème, langue. Nom et identifiant restent en
// lecture seule (§CLAUDE.md "Mon profil & Paramètres") — seul un Titulaire/
// Admin les modifie, depuis admin/comptes. Hors MODULE_ACCESS (voir
// app.routes.ts) : accessible à n'importe quel rôle connecté, comme /dashboard.
@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './profil.component.html',
  styleUrl: './profil.component.scss',
})
export class ProfilComponent {
  private readonly auth = inject(AuthService);
  private readonly profilService = inject(ProfilService);
  private readonly feedback = inject(FeedbackService);

  readonly utilisateur = this.auth.user;
  readonly themeOptions = THEME_OPTIONS;

  readonly savingMotDePasse = signal(false);
  readonly errorMotDePasse = signal<string | null>(null);
  readonly savingPreferences = signal(false);

  ancien = '';
  nouveau = '';
  confirmation = '';

  initiales(): string {
    const nom = this.utilisateur()?.name ?? '';
    return nom
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((mot) => mot[0]?.toUpperCase())
      .join('');
  }

  themeActuel(): string {
    return this.utilisateur()?.theme ?? 'pharmacie-de-quartier';
  }

  langueActuelle(): string {
    return this.utilisateur()?.langue ?? 'fr';
  }

  peutSoumettreMotDePasse(): boolean {
    return this.ancien.length > 0 && this.nouveau.length >= 8 && this.nouveau === this.confirmation && !this.savingMotDePasse();
  }

  changerMotDePasse(): void {
    if (!this.peutSoumettreMotDePasse()) return;

    this.savingMotDePasse.set(true);
    this.errorMotDePasse.set(null);

    this.profilService.changerMotDePasse({ ancien: this.ancien, nouveau: this.nouveau }).subscribe({
      next: () => {
        this.savingMotDePasse.set(false);
        this.ancien = '';
        this.nouveau = '';
        this.confirmation = '';
        this.feedback.succes('PROFIL.MOT_DE_PASSE.SUCCES');
      },
      error: (err) => {
        this.savingMotDePasse.set(false);
        this.errorMotDePasse.set(err?.error?.error ?? 'PROFIL.MOT_DE_PASSE.ERREUR');
      },
    });
  }

  choisirTheme(theme: Theme): void {
    if (theme === this.themeActuel() || this.savingPreferences()) return;

    this.savingPreferences.set(true);
    this.profilService.changerPreferences({ theme }).subscribe({
      next: () => {
        this.savingPreferences.set(false);
        this.feedback.succes('PROFIL.APPARENCE.SUCCES');
      },
      error: () => this.savingPreferences.set(false),
    });
  }

  choisirLangue(langue: string): void {
    if (langue === this.langueActuelle() || this.savingPreferences()) return;

    this.savingPreferences.set(true);
    this.profilService.changerPreferences({ langue }).subscribe({
      next: () => {
        this.savingPreferences.set(false);
        this.feedback.succes('PROFIL.LANGUE.SUCCES');
      },
      error: () => this.savingPreferences.set(false),
    });
  }
}
