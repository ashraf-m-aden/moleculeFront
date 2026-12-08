import { Injectable } from '@angular/core';

// Les 3 identités déjà maquettées pour Molecule+ (voir CLAUDE.md §
// "Identité visuelle" et § "Mon profil & Paramètres") — liste fermée, pas un
// sélecteur de couleur libre. `pharmacie-de-quartier` reste le thème par
// défaut : on le retire de `<html>` plutôt que de le poser explicitement,
// pour qu'un compte sans préférence enregistrée (ou une valeur legacy
// inconnue) retombe silencieusement sur l'identité actuelle sans y penser.
export type Theme = 'pharmacie-de-quartier' | 'comptoir-du-marche' | 'console-de-pilotage';

export interface ThemeOption {
  value: Theme;
  label: string;
  description: string;
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'pharmacie-de-quartier', label: 'Pharmacie de quartier', description: 'Vert apothicaire — identité actuelle' },
  { value: 'comptoir-du-marche', label: 'Comptoir du marché', description: 'Safran & indigo' },
  { value: 'console-de-pilotage', label: 'Console de pilotage', description: 'Sombre ambré' },
];

const THEME_PAR_DEFAUT: Theme = 'pharmacie-de-quartier';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  /** Pose (ou retire) `data-theme` sur `<html>` — voir `_theme-vars.scss` pour les blocs correspondants. */
  appliquer(theme: string | null | undefined): void {
    const valide = THEME_OPTIONS.some((t) => t.value === theme) ? (theme as Theme) : THEME_PAR_DEFAUT;

    if (valide === THEME_PAR_DEFAUT) {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', valide);
    }
  }
}
