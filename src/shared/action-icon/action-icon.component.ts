import { Component, Input } from '@angular/core';

export type NomIconeAction =
  | 'edit'
  | 'power'
  | 'plus'
  | 'search'
  | 'x'
  | 'check'
  | 'send'
  | 'lock'
  | 'package'
  | 'eye'
  | 'download'
  | 'upload';

// Petite icône décorative posée à côté du libellé d'un bouton/lien d'action
// (Nouveau, Modifier, Désactiver, Rechercher, Envoyer, Importer...) — demande
// explicite de l'utilisateur ("rends l'expérience plus intéressante") posée
// sur tous les écrans à la fois, d'où un composant partagé plutôt qu'un SVG
// recopié des dizaines de fois : un seul endroit à corriger si un glyphe
// doit changer. Générique comme shared/module-icon : un seul `@Input() nom`,
// aucune règle métier. Taille et alignement fixés une fois pour toutes ici
// (`:host`), pas par chaque écran appelant.
@Component({
  selector: 'app-action-icon',
  standalone: true,
  templateUrl: './action-icon.component.html',
  styleUrl: './action-icon.component.scss',
})
export class ActionIconComponent {
  @Input({ required: true }) nom!: NomIconeAction;
}
