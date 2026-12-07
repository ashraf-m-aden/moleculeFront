import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from 'services/core/auth.service';
import { getRoleLabel } from 'core/structure/role';
import { accessibleDashboardModules } from 'core/structure/dashboard-modules';
import { ModuleIconComponent } from 'shared/module-icon/module-icon.component';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [TranslateModule, RouterLink, ModuleIconComponent, AideBoutonComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);

  user = this.authService.user;

  readonly roleLabels = computed(() => (this.user()?.roles ?? []).map(getRoleLabel));

  /**
   * Contrairement à la sidebar (qui ne liste que les écrans réels), le tableau
   * de bord garde aussi les modules "Bientôt" visibles — c'est l'endroit pour
   * prévisualiser toute la roadmap, pas seulement pour naviguer.
   */
  readonly modules = computed(() => accessibleDashboardModules(this.user()?.roles ?? []));
}
