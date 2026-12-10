import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { SessionCaisseService } from 'services/vente-caisse/session-caisse.service';
import { SessionCaisse } from 'core/types/SessionCaisse';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-session-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './session-list.component.html',
})
export class SessionListComponent {
  private readonly sessionService = inject(SessionCaisseService);

  readonly sessions = signal<SessionCaisse[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  filtreStatut = '';
  filtrePoste = '';
  filtreDateDebut = '';
  filtreDateFin = '';

  constructor() {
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

  nomUtilisateur(session: SessionCaisse): string {
    return typeof session.utilisateur === 'string' ? session.utilisateur : session.utilisateur.name;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.sessionService
      .listPagine({
        statut: this.filtreStatut || undefined,
        poste: this.filtrePoste || undefined,
        dateDebut: this.filtreDateDebut || undefined,
        dateFin: this.filtreDateFin || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.sessions.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('VENTE_CAISSE.SESSIONS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }
}
