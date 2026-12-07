import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

// Générique comme shared/module-icon, shared/aide : aucune règle métier,
// juste page/totalPages/pageChange — l'écran appelant garde la query et
// relance son propre chargement.
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [TranslateModule],
  templateUrl: './pagination.component.html',
})
export class PaginationComponent {
  @Input({ required: true }) page = 1;
  @Input({ required: true }) totalPages = 1;
  @Output() readonly pageChange = new EventEmitter<number>();

  precedent(): void {
    if (this.page > 1) this.pageChange.emit(this.page - 1);
  }

  suivant(): void {
    if (this.page < this.totalPages) this.pageChange.emit(this.page + 1);
  }
}
