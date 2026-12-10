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
  // Params d'interpolation optionnels (ex. {{n}} dans un message "N
  // éléments mis à jour") — résolus avec la clé par `| translate: params`
  // côté affichage, jamais fusionnés dans un texte déjà traduit.
  private readonly paramsSignal = signal<Record<string, unknown> | undefined>(undefined);
  readonly message = this.messageSignal.asReadonly();
  readonly params = this.paramsSignal.asReadonly();

  private minuteur: ReturnType<typeof setTimeout> | null = null;

  succes(cleTraduction: string, params?: Record<string, unknown>): void {
    this.messageSignal.set(cleTraduction);
    this.paramsSignal.set(params);
    if (this.minuteur) clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => {
      this.messageSignal.set(null);
      this.paramsSignal.set(undefined);
    }, DUREE_AFFICHAGE_MS);
  }

  effacer(): void {
    if (this.minuteur) clearTimeout(this.minuteur);
    this.messageSignal.set(null);
    this.paramsSignal.set(undefined);
  }
}
