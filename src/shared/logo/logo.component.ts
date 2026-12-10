import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Logo Molecule+ (symbole « molécule + croix de pharmacie » + logotype),
 * voir docs/logo/charte-logo.md pour la charte complète (grille 64×64,
 * couleurs, règles d'usage). Couleurs volontairement indépendantes de la
 * palette de l'app (_theme-vars.scss) — décision actée avec l'utilisateur :
 * le logo garde ses propres couleurs partout, l'UI garde le vert apothicaire.
 */
export type LogoVariant = 'principal' | 'sombre' | 'icone' | 'monochrome';

@Component({
  selector: 'app-logo',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './logo.component.html',
  styleUrl: './logo.component.scss',
})
export class LogoComponent {
  /**
   * principal : fond blanc/clair (ex. écran de connexion).
   * sombre : fond bleu nuit.
   * icone : carré vert accent à coins arrondis, sans le nom — favicon, écran d'accueil.
   * monochrome : posé sur un fond vert de la marque (ex. sidebar) — tout en blanc.
   */
  @Input() variant: LogoVariant = 'principal';
  /** Ignoré (forcé à faux) pour la variante `icone`, qui n'affiche jamais le nom. */
  @Input() avecNom = true;
  @Input() taille = 40;
}
