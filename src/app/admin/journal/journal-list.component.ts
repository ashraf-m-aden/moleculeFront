import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { JournalService } from 'services/admin/journal.service';
import { MODULE_JOURNAL_LABELS } from 'core/structure/journal-labels';
import { ROLE_LABELS, Role } from 'core/structure/role';
import { EntreeJournal } from 'core/types/Journal';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

@Component({
  selector: 'app-journal-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './journal-list.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss'],
})
export class JournalListComponent {
  private readonly service = inject(JournalService);

  readonly modules = Object.entries(MODULE_JOURNAL_LABELS);
  readonly libelles = MODULE_JOURNAL_LABELS;
  readonly entrees = signal<EntreeJournal[]>([]);
  readonly acteurs = signal<{ _id: string; nom: string }[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(50);

  filtre = { module: '', utilisateur: '', q: '', dateDebut: '', dateFin: '' };

  constructor() {
    this.service.acteurs().subscribe((acteurs) => this.acteurs.set(acteurs));
    this.charger();
  }

  roles(entree: EntreeJournal): string {
    return entree.roles.map((r) => ROLE_LABELS[r as Role] ?? r).join(', ');
  }

  rechercher(): void {
    this.page.set(1);
    this.charger();
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.charger();
  }

  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.rechercher();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.listPagine({ ...this.filtre, page: this.page(), limite: this.limite() }).subscribe({
      next: ({ items, total }) => {
        this.entrees.set(items);
        this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('ADMIN.JOURNAL.ERREUR');
        this.loading.set(false);
      },
    });
  }
}
