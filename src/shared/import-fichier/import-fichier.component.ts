import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { Workbook } from 'exceljs';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

/** Une ligne de fichier Excel lue : valeur brute par en-tête de colonne. */
export type LigneFichier = Record<string, string | number | Date>;

// Composant générique : il ne connaît ni commande ni produit, juste un
// fichier .xlsx/.xls à lire et une liste d'en-têtes pour le modèle à
// télécharger — même esprit "shared = sans règle métier" que
// shared/csv-import. Contrairement à csv-import (qui émet du texte brut pour
// que le parent poste un CSV tel quel au backend), ce composant parse
// lui-même le fichier binaire (ExcelJS gère .xlsx/.xls de façon uniforme) et
// émet des lignes déjà structurées — le rapprochement/la correction restent
// entièrement à la charge de l'écran appelant.
@Component({
  selector: 'app-import-fichier',
  standalone: true,
  imports: [CommonModule, TranslateModule, ActionIconComponent],
  templateUrl: './import-fichier.component.html',
})
export class ImportFichierComponent {
  @Input() enCours = false;
  @Input({ required: true }) colonnesAttendues!: string[];
  @Output() lignesImportees = new EventEmitter<LigneFichier[]>();
  @Output() erreurLecture = new EventEmitter<void>();

  @ViewChild('entreeFichier') entreeFichier!: ElementRef<HTMLInputElement>;

  async onFichier(event: Event): Promise<void> {
    const entree = event.target as HTMLInputElement;
    const fichier = entree.files?.[0];
    // Vide l'input tout de suite — même geste que csv-import : un nouvel
    // import du même fichier (après correction) sous le même nom doit
    // redéclencher `change`.
    entree.value = '';
    if (!fichier) return;

    try {
      const tampon = await fichier.arrayBuffer();
      const classeur = new Workbook();
      await classeur.xlsx.load(tampon);
      const feuille = classeur.worksheets[0];
      if (!feuille) {
        this.erreurLecture.emit();
        return;
      }

      let entetes: string[] = [];
      const lignes: LigneFichier[] = [];

      feuille.eachRow((row, numeroLigne) => {
        const valeurs = row.values as unknown[];
        if (numeroLigne === 1) {
          entetes = valeurs.slice(1).map((v) => String(v ?? '').trim());
          return;
        }

        const ligne: LigneFichier = {};
        entetes.forEach((entete, i) => {
          if (!entete) return;
          let valeur = valeurs[i + 1];
          // Une cellule de formule renvoie { formula, result } plutôt que la
          // valeur directe — on ne garde que le résultat déjà calculé.
          if (valeur && typeof valeur === 'object' && !(valeur instanceof Date) && 'result' in (valeur as object)) {
            valeur = (valeur as { result: unknown }).result;
          }
          ligne[entete] = (valeur as string | number | Date | undefined) ?? '';
        });
        lignes.push(ligne);
      });

      this.lignesImportees.emit(lignes);
    } catch {
      this.erreurLecture.emit();
    }
  }

  async telechargerModele(): Promise<void> {
    const classeur = new Workbook();
    const feuille = classeur.addWorksheet('Modèle');
    feuille.addRow(this.colonnesAttendues);

    const tampon = await classeur.xlsx.writeBuffer();
    const blob = new Blob([tampon], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'modele-import.xlsx';
    lien.click();
    URL.revokeObjectURL(url);
  }
}
