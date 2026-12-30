import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from 'services/core/auth.service';
import { environment } from 'environments/environment';
import { ROLE_OPTIONS, RoleOption } from 'core/structure/role';
import { LogoComponent } from 'shared/logo/logo.component';

// Mot de passe des comptes créés par `npm run seed:dev-roles` côté backend
// (molecule-plus-back/app/scripts/seed-dev-roles.js) — voir ce fichier pour
// l'avertissement complet : ces comptes ne doivent exister que sur une base
// locale/dev, jamais en staging ni en production.
const MOT_DE_PASSE_DEV = 'dev1234';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, LogoComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  login = '';
  password = '';
  loading = signal(false);
  error = signal<string | null>(null);

  // `@if (!estProduction)` dans le gabarit masque ce bloc en production —
  // mais ça reste une barrière d'affichage, pas la vraie barrière de
  // sécurité : celle-ci est le script de seed qu'on ne lance jamais contre
  // une base de prod. Si ces comptes n'existent pas en base, les boutons
  // échoueraient de toute façon avec la même erreur qu'un mauvais mot de
  // passe — rien à cacher de plus que "identifiants invalides".
  readonly demo = environment.demo;
  /** En local et sur l'image de démonstration seulement. */
  readonly comptesProposes = environment.demo || !environment.production;
  readonly rolesDev: readonly RoleOption[] = ROLE_OPTIONS;

  submit(): void {
    if (!this.login || !this.password) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.authService.login(this.login, this.password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.status === 429 ? 'AUTH.LOGIN_TROP_ESSAIS' : 'AUTH.LOGIN_ERROR');
      },
    });
  }

  connexionRapide(role: RoleOption): void {
    this.login = role.value.toLowerCase();
    this.password = MOT_DE_PASSE_DEV;
    this.submit();
  }
}
