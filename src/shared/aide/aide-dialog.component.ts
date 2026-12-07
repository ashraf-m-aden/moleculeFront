import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';

export interface AideDialogData {
  titre: string;
  paragraphes: string[];
}

// Contenu du mat-dialog ouvert par AideBoutonComponent. `data` arrive déjà
// traduite (le composant appelant résout les clés via `| translate` avant de
// les passer) — ce composant ne connaît aucune clé i18n, juste du texte.
// Volontairement sans style Material (mat-button, mat-dialog-title...) : on
// réutilise MatDialog uniquement pour son mécanisme (overlay, fond assombri,
// échap pour fermer, piège de focus), pas pour son thème — l'app n'a pas de
// thème Material chargé (voir styles.scss), tout le visuel vient des
// tokens/classes déjà utilisés partout ailleurs dans ce repo.
@Component({
  selector: 'app-aide-dialog',
  standalone: true,
  imports: [TranslateModule],
  templateUrl: './aide-dialog.component.html',
  styleUrl: './aide-dialog.component.scss',
})
export class AideDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AideDialogComponent>);
  readonly data = inject<AideDialogData>(MAT_DIALOG_DATA);

  fermer(): void {
    this.dialogRef.close();
  }
}
