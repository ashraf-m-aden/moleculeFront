import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { CommandeFournisseurService } from 'services/approvisionnement/commande-fournisseur.service';
import { AuthService } from 'services/core/auth.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_GESTION_COMMANDES } from 'core/structure/approvisionnement-roles';
import { STATUT_COMMANDE_LABELS, STATUT_COMMANDE_BADGE, STATUT_COMMANDE_OPTIONS } from 'core/structure/commande-fournisseur-labels';
import { CommandeFournisseur } from 'core/types/CommandeFournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

@Component({
  selector: 'app-commande-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent],
  templateUrl: './commande-list.component.html',
})
export class CommandeListComponent {
  private readonly commandeService = inject(CommandeFournisseurService);
  private readonly authService = inject(AuthService);

  readonly statutLabels = STATUT_COMMANDE_LABELS;
  readonly statutBadge = STATUT_COMMANDE_BADGE;
  readonly statutOptions = STATUT_COMMANDE_OPTIONS;

  readonly commandes = signal<CommandeFournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  filtreStatut = '';

  constructor() {
    this.charger();
  }

  /** Bouton « Nouvelle commande » réservé à Titulaire/Gestionnaire — voir docs/metier-officine.md §4. */
  peutGererCommandes(): boolean {
    return hasAnyRole(this.authService.user()?.roles ?? [], ...ROLES_GESTION_COMMANDES);
  }

  nomFournisseur(commande: CommandeFournisseur): string {
    return typeof commande.fournisseur === 'string' ? commande.fournisseur : commande.fournisseur.raisonSociale;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.commandeService.list({ statut: this.filtreStatut || undefined }).subscribe({
      next: (commandes) => {
        this.commandes.set(commandes);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('APPROVISIONNEMENT.COMMANDES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
