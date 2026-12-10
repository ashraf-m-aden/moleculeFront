import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';
import { PromptDialogComponent, PromptDialogData } from './prompt-dialog.component';

// Remplace les prompt() natifs du navigateur par un unique mat-dialog
// générique (même mécanique que shared/confirm/confirm.service.ts).
// `demander()` retourne `string | null` — jamais `string | undefined` —
// annuler/Échap/clic sur le fond assombri comptent tous comme "pas de motif".
@Injectable({ providedIn: 'root' })
export class PromptService {
  private readonly dialog = inject(MatDialog);

  demander(data: PromptDialogData): Observable<string | null> {
    return this.dialog
      .open(PromptDialogComponent, { data, maxWidth: '440px', autoFocus: true })
      .afterClosed()
      .pipe(map((resultat) => resultat ?? null));
  }
}
