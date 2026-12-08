import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';

// Remplace les confirm() natifs du navigateur (non stylés, et dont la
// fermeture est parfois ignorée par un clic programmatique — voir les notes
// "piège de clic natif" dans CLAUDE.md) par un unique mat-dialog générique.
// `demander()` retourne un booléen propre plutôt que `boolean | undefined`
// (annuler/Échap/clic sur le fond assombri doivent tous compter comme "non").
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(MatDialog);

  demander(data: ConfirmDialogData): Observable<boolean> {
    return this.dialog
      .open(ConfirmDialogComponent, { data, maxWidth: '440px', autoFocus: false })
      .afterClosed()
      .pipe(map((resultat) => resultat === true));
  }
}
