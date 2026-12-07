import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from 'services/core/auth.service';
import { InventaireService } from 'services/stock-lots/inventaire.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { InventaireResume } from 'core/types/Inventaire';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

@Component({
  selector: 'app-inventaire-list',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent],
  templateUrl: './inventaire-list.component.html',
})
export class InventaireListComponent {
  private readonly authService = inject(AuthService);
  private readonly inventaireService = inject(InventaireService);

  readonly inventaires = signal<InventaireResume[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    this.charger();
  }

  peutCompter(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.STOCK_LOTS, 'ecriture');
  }

  nomUtilisateur(inventaire: InventaireResume): string {
    return typeof inventaire.utilisateur === 'string' ? inventaire.utilisateur : inventaire.utilisateur.name;
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.inventaireService.list().subscribe({
      next: (inventaires) => {
        this.inventaires.set(inventaires);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.INVENTAIRES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
