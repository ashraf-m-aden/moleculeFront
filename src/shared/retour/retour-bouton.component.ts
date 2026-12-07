import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

// Flèche de retour posée à gauche du titre sur tout écran "enfant" (formulaire,
// détail, réception) — jamais sur les écrans de liste ni le tableau de bord,
// qui sont le point d'entrée de leur module. Même glyphe que l'ancien bouton
// de repli de la sidebar (voir layout/shell/shell.component.html) : ce
// dernier porte maintenant une icône différente pour ne pas se confondre
// avec celle-ci. Générique comme shared/aide : l'écran appelant fournit sa
// propre destination de retour, ce composant ne connaît aucune règle métier.
@Component({
  selector: 'app-retour-bouton',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './retour-bouton.component.html',
  styleUrl: './retour-bouton.component.scss',
})
export class RetourBoutonComponent {
  @Input({ required: true }) vers!: string | any[];
}
