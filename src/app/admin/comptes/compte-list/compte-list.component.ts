import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CompteService } from 'services/admin/compte.service';
import { getRoleLabel } from 'core/structure/role';
import { UserLoad } from 'core/types/User';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ConfirmService } from 'shared/confirm/confirm.service';

const LIMITE_PAR_PAGE_DEFAUT = 50;

@Component({
  selector: 'app-compte-list',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent],
  templateUrl: './compte-list.component.html',
})
export class CompteListComponent {
  private readonly compteService = inject(CompteService);
  private readonly translate = inject(TranslateService);
  private readonly confirmService = inject(ConfirmService);

  readonly getRoleLabel = getRoleLabel;

  readonly comptes = signal<UserLoad[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);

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

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.compteService.listPagine({ page: this.page(), limite: this.limite() }).subscribe({
      next: ({ items, total }) => {
        this.comptes.set(items);
        this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('ADMIN.COMPTES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  basculerActivation(compte: UserLoad): void {
    if (!compte.enabled) {
      this.compteService.enable(compte._id).subscribe(() => this.charger());
      return;
    }
    this.confirmService
      .demander({ message: this.translate.instant('ADMIN.COMPTES.CONFIRM_DESACTIVATION', { nom: compte.name }), danger: true })
      .subscribe((ok) => {
        if (ok) this.compteService.disable(compte._id).subscribe(() => this.charger());
      });
  }
}
