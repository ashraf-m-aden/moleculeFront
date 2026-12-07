import { Component, inject, Input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AideDialogComponent, AideDialogData } from './aide-dialog.component';

// Petit rond "?" générique, posé à côté du titre de n'importe quel écran,
// qui ouvre un mat-dialog expliquant l'écran en langage simple pour
// l'utilisateur final (pas de documentation technique). Même esprit que
// shared/module-icon et shared/csv-import : composant sans aucune règle
// métier, l'écran appelant lui passe juste son propre texte déjà traduit.
@Component({
  selector: 'app-aide-bouton',
  standalone: true,
  templateUrl: './aide-bouton.component.html',
  styleUrl: './aide-bouton.component.scss',
})
export class AideBoutonComponent {
  private readonly dialog = inject(MatDialog);

  @Input({ required: true }) titre!: string;
  @Input({ required: true }) paragraphes!: string[];

  ouvrir(): void {
    const data: AideDialogData = { titre: this.titre, paragraphes: this.paragraphes };
    this.dialog.open(AideDialogComponent, { data, maxWidth: '480px', autoFocus: false });
  }
}
