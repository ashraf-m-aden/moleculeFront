import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { CompteService } from 'services/admin/compte.service';
import { FeedbackService } from 'services/core/feedback.service';
import { UserCreateInput, UserUpdateInput } from 'core/types/User';
import { ROLE_OPTIONS } from 'core/structure/role';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

@Component({
  selector: 'app-compte-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './compte-form.component.html',
})
export class CompteFormComponent {
  private readonly compteService = inject(CompteService);
  private readonly feedback = inject(FeedbackService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly roleOptions = ROLE_OPTIONS;

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  idEdition: string | null = null;

  // Un seul modèle couvre les deux modes : `login`/`password` sont ignorés par le PUT
  // (molecule-plus-back/app/routes/users.js ne les lit jamais sur update), pas besoin de deux types.
  modele: UserCreateInput & Partial<UserUpdateInput> = {
    login: '',
    password: '',
    name: '',
    roles: [],
    siteId: '',
    enabled: true,
  };

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.idEdition = id;
      this.loading.set(true);

      this.compteService.get(id).subscribe({
        next: (compte) => {
          this.modele = { ...compte, password: '' };
          this.loading.set(false);
        },
        error: () => {
          this.error.set('ADMIN.COMPTES.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
    }
  }

  roleCoche(role: string): boolean {
    return this.modele.roles.includes(role);
  }

  basculerRole(role: string, coche: boolean): void {
    this.modele.roles = coche ? [...this.modele.roles, role] : this.modele.roles.filter((r) => r !== role);
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    const requete = this.idEdition
      ? this.compteService.update(this.idEdition, {
          name: this.modele.name,
          roles: this.modele.roles,
          siteId: this.modele.siteId || null,
          enabled: this.modele.enabled ?? true,
        })
      : this.compteService.create({
          login: this.modele.login,
          password: this.modele.password,
          name: this.modele.name,
          roles: this.modele.roles,
          siteId: this.modele.siteId || null,
        });

    requete.subscribe({
      next: () => {
        this.feedback.succes(this.idEdition ? 'ADMIN.COMPTES.FORM.SUCCES_MODIFICATION' : 'ADMIN.COMPTES.FORM.SUCCES_CREATION');
        this.router.navigate(['/admin/comptes']);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'ADMIN.COMPTES.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
