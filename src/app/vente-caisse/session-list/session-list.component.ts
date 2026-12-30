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
  styleUrls: ['../../../shared/styles/ecrans.scss'],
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
  seulementEcarts = false;

  readonly vues = [
    { cle: 'toutes', statut: '', ecart: false },
    { cle: 'ouvertes', statut: 'ouverte', ecart: false },
    { cle: 'fermees', statut: 'fermee', ecart: false },
    { cle: 'ecart', statut: '', ecart: true },
  ];
  /** Nombre de sessions par vue, avec les autres filtres en cours. */
  readonly nombres = signal<Record<string, number>>({});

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

  filtrerVue(statut: string, ecart: boolean): void {
    this.filtreStatut = statut;
    this.seulementEcarts = ecart;
    this.rechercher();
  }

  nomUtilisateur(session: SessionCaisse): string {
    return typeof session.utilisateur === 'string' ? session.utilisateur : session.utilisateur.name;
  }

  private filtres() {
    return {
      poste: this.filtrePoste || undefined,
      dateDebut: this.filtreDateDebut || undefined,
      dateFin: this.filtreDateFin || undefined,
    };
  }

  private compter(): void {
    for (const vue of this.vues) {
      this.sessionService
        .listPagine({ ...this.filtres(), statut: vue.statut || undefined, ecart: vue.ecart || undefined, page: 1, limite: 1 })
        .subscribe(({ total }) => this.nombres.update((n) => ({ ...n, [vue.cle]: total })));
    }
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.compter();

    this.sessionService
      .listPagine({
        ...this.filtres(),
        statut: this.filtreStatut || undefined,
        ecart: this.seulementEcarts || undefined,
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
