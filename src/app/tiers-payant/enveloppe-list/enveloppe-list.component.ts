import { Component, TemplateRef, inject, signal, viewChild } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { EnveloppeService } from 'services/tiers-payant/enveloppe.service';
import { OrganismeService } from 'services/tiers-payant/organisme.service';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { BADGE_ENVELOPPE } from 'core/structure/facture-labels';
import { Enveloppe, Organisme } from 'core/types/TiersPayant';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';

@Component({
  selector: 'app-enveloppe-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, ActionIconComponent, PaginationComponent],
  templateUrl: './enveloppe-list.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './enveloppe-list.component.scss'],
})
export class EnveloppeListComponent {
  private readonly service = inject(EnveloppeService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly dialog = inject(MatDialog);
  private readonly formulaire = viewChild.required<TemplateRef<unknown>>('formulaire');
  private dialogue?: MatDialogRef<unknown>;

  readonly badges = BADGE_ENVELOPPE;
  readonly statuts = Object.keys(BADGE_ENVELOPPE);
  readonly organismes = signal<Organisme[]>([]);
  readonly enveloppes = signal<Enveloppe[]>([]);
  readonly error = signal<string | null>(null);
  readonly working = signal(false);
  readonly page = signal(1);
  readonly limite = signal(50);
  readonly totalPages = signal(1);

  nouvelle = { nom: '', organisme: '' };
  filtreOrganisme = '';
  filtreStatut = '';

  constructor() {
    inject(OrganismeService).list().subscribe((liste) => this.organismes.set(liste));
    this.charger();
  }

  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.CLIENTS, 'ecriture');
  }

  ouvrir(): void {
    this.nouvelle = { nom: '', organisme: this.filtreOrganisme };
    this.error.set(null);
    this.dialogue = this.dialog.open(this.formulaire(), { width: '520px', maxWidth: '96vw' });
  }

  fermer(): void {
    this.dialogue?.close();
  }

  part(e: Enveloppe): number {
    return e.total ? Math.round((e.montantRegle / e.total) * 100) : 0;
  }

  filtrerStatut(statut: string): void {
    this.filtreStatut = statut;
    this.rechercher();
  }

  creer(): void {
    this.error.set(null);
    this.working.set(true);
    this.service.creer({ nom: this.nouvelle.nom.trim(), organisme: this.nouvelle.organisme }).subscribe({
      next: (e) => {
        this.fermer();
        this.router.navigate(['/tiers-payant/enveloppes', e._id]);
      },
      error: (err) => {
        this.working.set(false);
        this.error.set(err?.error?.error ?? 'TIERS_PAYANT.ERREUR_ENREGISTREMENT');
      },
    });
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
    this.service
      .listPagine({ organisme: this.filtreOrganisme, statut: this.filtreStatut, page: this.page(), limite: this.limite() })
      .subscribe({
        next: ({ items, total }) => {
          this.enveloppes.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
        },
        error: () => this.error.set('TIERS_PAYANT.ERREUR_CHARGEMENT'),
      });
  }
}
