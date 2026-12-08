import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';

export interface ConfirmDialogData {
  /** Défaut : "Confirmation" traduit — la plupart des appelants n'ont qu'une question, pas un vrai titre distinct. */
  titre?: string;
  message: string;
  /** Action destructive (désactivation, annulation...) : bouton de confirmation en rouge plutôt qu'en vert primaire. */
  danger?: boolean;
  confirmerLabel?: string;
  annulerLabel?: string;
}

// Contenu du mat-dialog ouvert par ConfirmService — même esprit que
// shared/aide/aide-dialog.component.ts : on réutilise MatDialog uniquement
// pour son mécanisme (overlay, fond assombri, échap pour fermer, piège de
// focus), pas pour son thème. Remplace les confirm() natifs du navigateur
// (non stylés, bloquants de façon non contrôlable) par ce dialogue unique —
// voir ConfirmService pour l'API appelante.
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [TranslateModule],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent, boolean>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  annuler(): void {
    this.dialogRef.close(false);
  }

  confirmer(): void {
    this.dialogRef.close(true);
  }
}
