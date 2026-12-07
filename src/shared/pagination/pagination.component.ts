import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

export const TAILLES_PAGE_DEFAUT: readonly number[] = [10, 25, 50, 100];

// Générique comme shared/module-icon, shared/aide : aucune règle métier,
// juste page/totalPages/limite + pageChange/limiteChange — l'écran appelant
// garde la query (recherche, filtres) et relance son propre chargement.
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  templateUrl: './pagination.component.html',
})
export class PaginationComponent {
  @Input({ required: true }) page = 1;
  @Input({ required: true }) totalPages = 1;
  @Input({ required: true }) limite = 50;
  @Input() taillesDisponibles: readonly number[] = TAILLES_PAGE_DEFAUT;
  @Output() readonly pageChange = new EventEmitter<number>();
  @Output() readonly limiteChange = new EventEmitter<number>();

  precedent(): void {
    if (this.page > 1) this.pageChange.emit(this.page - 1);
  }

  suivant(): void {
    if (this.page < this.totalPages) this.pageChange.emit(this.page + 1);
  }

  onLimiteChange(event: Event): void {
    const valeur = Number((event.target as HTMLSelectElement).value);
    if (valeur !== this.limite) this.limiteChange.emit(valeur);
  }
}
