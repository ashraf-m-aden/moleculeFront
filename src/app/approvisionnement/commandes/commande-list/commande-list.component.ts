import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { CommandeFournisseurService } from 'services/approvisionnement/commande-fournisseur.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { AuthService } from 'services/core/auth.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_GESTION_COMMANDES } from 'core/structure/approvisionnement-roles';
import { STATUT_COMMANDE_LABELS, STATUT_COMMANDE_BADGE, STATUT_COMMANDE_OPTIONS } from 'core/structure/commande-fournisseur-labels';
import { CommandeFournisseur } from 'core/types/CommandeFournisseur';
import { Fournisseur } from 'core/types/Fournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-commande-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './commande-list.component.html',
})
export class CommandeListComponent {
  private readonly commandeService = inject(CommandeFournisseurService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly authService = inject(AuthService);

  readonly statutLabels = STATUT_COMMANDE_LABELS;
  readonly statutBadge = STATUT_COMMANDE_BADGE;
  readonly statutOptions = STATUT_COMMANDE_OPTIONS;

  readonly commandes = signal<CommandeFournisseur[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  filtreStatut = '';
  filtreFournisseur = '';
  filtreDateDebut = '';
  filtreDateFin = '';

  constructor() {
    this.fournisseurService.list().subscribe((fournisseurs) => this.fournisseurs.set(fournisseurs));
    this.charger();
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.charger();
  }

  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.page.set(1);
    this.charger();
  }

  rechercher(): void {
    this.page.set(1);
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

    this.commandeService
      .listPagine({
        statut: this.filtreStatut || undefined,
        fournisseur: this.filtreFournisseur || undefined,
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.commandes.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('APPROVISIONNEMENT.COMMANDES.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }
}
