import { Component, EventEmitter, Input, Output, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { RapportImport } from 'core/types/Import';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

// Composant générique : il ne connaît ni produit ni fournisseur, juste un
// fichier à lire et une liste de noms de colonnes pour le modèle à
// télécharger — même logique que "shared/ reste sans règle métier" déjà
// posée pour module-icon.component. Le parent fait l'appel HTTP et renvoie
// le rapport via [rapport] ; ce composant ne fait jamais de requête lui-même.
@Component({
  selector: 'app-csv-import',
  standalone: true,
  imports: [CommonModule, TranslateModule, ActionIconComponent],
  templateUrl: './csv-import.component.html',
})
export class CsvImportComponent {
  @Input() enCours = false;
  @Input() rapport: RapportImport | null = null;
  @Input({ required: true }) colonnesModele!: string[];
  @Output() fichierChoisi = new EventEmitter<string>();

  @ViewChild('entreeFichier') entreeFichier!: ElementRef<HTMLInputElement>;

  onFichier(event: Event): void {
    const entree = event.target as HTMLInputElement;
    const fichier = entree.files?.[0];
    if (!fichier) return;

    const lecteur = new FileReader();
    lecteur.onload = () => this.fichierChoisi.emit(lecteur.result as string);
    lecteur.readAsText(fichier);

    // Vide l'input pour qu'un nouvel import du même fichier (après correction
    // des erreurs signalées, mais sous le même nom) redéclenche bien `change`.
    entree.value = '';
  }

  telechargerModele(): void {
    const contenu = this.colonnesModele.join(',') + '\n';
    const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'modele-import.csv';
    lien.click();
    URL.revokeObjectURL(url);
  }
}
