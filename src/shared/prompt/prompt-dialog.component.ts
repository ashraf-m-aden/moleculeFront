import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';

export interface PromptDialogData {
  /** Défaut : "Confirmation" traduit — même repli que ConfirmDialogData. */
  titre?: string;
  message: string;
  placeholder?: string;
  valeurInitiale?: string;
  confirmerLabel?: string;
  annulerLabel?: string;
  /** Défaut true — vide, "Confirmer" reste grisé. */
  requis?: boolean;
}

// Contenu du mat-dialog ouvert par PromptService — même esprit que
// shared/confirm (MatDialog réutilisé pour son mécanisme seulement, jamais
// son thème), mais pour une saisie de texte plutôt qu'un simple oui/non.
// Remplace les prompt() natifs du navigateur (non stylés, et dont la
// fermeture par clic programmatique n'est pas fiable — voir le « piège de
// clic natif » documenté dans CLAUDE.md).
@Component({
  selector: 'app-prompt-dialog',
  standalone: true,
  imports: [FormsModule, TranslateModule],
  templateUrl: './prompt-dialog.component.html',
  styleUrl: './prompt-dialog.component.scss',
})
export class PromptDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<PromptDialogComponent, string>);
  readonly data = inject<PromptDialogData>(MAT_DIALOG_DATA);

  valeur = this.data.valeurInitiale ?? '';

  get requis(): boolean {
    return this.data.requis !== false;
  }

  peutConfirmer(): boolean {
    return !this.requis || this.valeur.trim().length > 0;
  }

  annuler(): void {
    this.dialogRef.close();
  }

  confirmer(): void {
    if (!this.peutConfirmer()) return;
    this.dialogRef.close(this.valeur.trim());
  }
}
