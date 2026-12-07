import { Injectable, signal } from '@angular/core';

const DUREE_AFFICHAGE_MS = 4000;

/**
 * Message de succès éphémère affiché une fois après une action (ex. retour
 * sur une liste après un enregistrement) — pas persisté, pas lié à une route
 * précise : le bandeau vit dans le châssis (shell.component.html) et s'efface
 * seul, le composant appelant n'a qu'à appeler `succes(cle)` avant de
 * naviguer. `cle` est une clé de traduction, résolue par `| translate` côté
 * affichage, jamais un texte déjà traduit.
 */
@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private readonly messageSignal = signal<string | null>(null);
  readonly message = this.messageSignal.asReadonly();

  private minuteur: ReturnType<typeof setTimeout> | null = null;

  succes(cleTraduction: string): void {
    this.messageSignal.set(cleTraduction);
    if (this.minuteur) clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => this.messageSignal.set(null), DUREE_AFFICHAGE_MS);
  }

  effacer(): void {
    if (this.minuteur) clearTimeout(this.minuteur);
    this.messageSignal.set(null);
  }
}
