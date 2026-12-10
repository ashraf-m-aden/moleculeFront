import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { SessionCaisseService } from 'services/vente-caisse/session-caisse.service';
import { FeedbackService } from 'services/core/feedback.service';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

// Point d'entrée du module : vérifie s'il existe déjà une session ouverte
// pour l'utilisateur courant (redirige directement vers le comptoir si oui)
// avant d'afficher le formulaire d'ouverture — même pattern que
// reception.component.ts qui redirige si l'état de la commande ne correspond
// pas à l'écran.
@Component({
  selector: 'app-vente-accueil',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './vente-accueil.component.html',
})
export class VenteAccueilComponent {
  private readonly sessionService = inject(SessionCaisseService);
  private readonly feedback = inject(FeedbackService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  poste = '';
  fondCaisseOuverture: number | null = null;

  constructor() {
    this.sessionService.courante().subscribe({
      next: () => this.router.navigate(['/vente-caisse/comptoir']),
      // 404 = aucune session ouverte, c'est le cas normal pour afficher ce formulaire.
      error: () => this.loading.set(false),
    });
  }

  ouvrir(): void {
    this.saving.set(true);
    this.error.set(null);

    this.sessionService.ouvrir({ poste: this.poste, fondCaisseOuverture: Number(this.fondCaisseOuverture) }).subscribe({
      next: () => {
        this.feedback.succes('VENTE_CAISSE.ACCUEIL.SUCCES_OUVERTURE');
        this.router.navigate(['/vente-caisse/comptoir']);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'VENTE_CAISSE.ACCUEIL.ERREUR_OUVERTURE');
      },
    });
  }
}
