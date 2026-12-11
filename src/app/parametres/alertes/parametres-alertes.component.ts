import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ParametreService } from 'services/parametres/parametre.service';
import { FeedbackService } from 'services/core/feedback.service';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';
import { SeuilsAlertes } from 'core/types/Parametre';

// Seuils de déclenchement des alertes (docs/metier-officine.md §11). Le §11
// dit "écart > seuil", "écart > tolérance", "après l'heure de fermeture",
// "aucune vente depuis N jours" — quatre valeurs que le code portait en dur
// (et dans deux cas, pas du tout : la détection se déclenchait sur le
// moindre écart non nul, et l'heure de fermeture était approximée par
// "ouverte un autre jour"). Cet écran est le seul endroit où ces quatre
// valeurs sont décidées ; la détection les relit à chaque passage.
//
// Les défauts (0, 0, "", 90) reproduisent exactement le comportement
// antérieur : ne rien toucher ici ne change rien. C'est pour ça que chaque
// champ porte un texte disant ce que vaut la valeur laissée vide, plutôt
// qu'un simple libellé.
@Component({
  selector: 'app-parametres-alertes',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './parametres-alertes.component.html',
  styleUrl: './parametres-alertes.component.scss',
})
export class ParametresAlertesComponent {
  private readonly parametreService = inject(ParametreService);
  private readonly feedback = inject(FeedbackService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  seuils: SeuilsAlertes = {
    seuilEcartInventaire: 0,
    toleranceEcartCaisse: 0,
    heureFermeture: '',
    joursDormant: 90,
  };

  constructor() {
    this.parametreService.get().subscribe({
      next: (parametre) => {
        // Un document Parametre créé avant l'existence de ces seuils n'a pas
        // le sous-document : on garde les valeurs par défaut ci-dessus
        // plutôt que d'afficher des champs vides qui écriraient des NaN.
        if (parametre.alertes) this.seuils = { ...this.seuils, ...parametre.alertes };
        this.loading.set(false);
      },
      error: () => {
        this.error.set('PARAMETRES.ALERTES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  /**
   * Le serveur refuse déjà `joursDormant < 1` et les nombres négatifs (`400`),
   * mais il répond en français brut, non traduit — un message d'API dans
   * l'interface. On valide donc ici aussi : le garde-fou serveur reste la
   * vraie barrière, celui-ci évite simplement d'aller chercher une erreur
   * qu'on sait déjà inévitable. `min` sur l'input ne suffit pas : il
   * n'empêche pas la saisie, seulement la validation natale du formulaire,
   * que ce composant n'utilise pas (pas de `<form>`).
   */
  private premierSeuilInvalide(): string | null {
    const nombres: [number, string][] = [
      [Number(this.seuils.seuilEcartInventaire), 'PARAMETRES.ALERTES.ERREUR_SEUIL_NEGATIF'],
      [Number(this.seuils.toleranceEcartCaisse), 'PARAMETRES.ALERTES.ERREUR_SEUIL_NEGATIF'],
    ];
    for (const [valeur, cle] of nombres) {
      if (!Number.isFinite(valeur) || valeur < 0) return cle;
    }
    const jours = Number(this.seuils.joursDormant);
    if (!Number.isFinite(jours) || jours < 1) return 'PARAMETRES.ALERTES.ERREUR_JOURS_DORMANT';
    return null;
  }

  enregistrer(): void {
    const invalide = this.premierSeuilInvalide();
    if (invalide) {
      this.error.set(invalide);
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.parametreService
      .update({
        alertes: {
          seuilEcartInventaire: Number(this.seuils.seuilEcartInventaire),
          toleranceEcartCaisse: Number(this.seuils.toleranceEcartCaisse),
          // `heureFermeture` reste une chaîne : "" est une valeur valide et
          // signifiante (aucune heure connue), pas un champ non rempli.
          heureFermeture: this.seuils.heureFermeture ?? '',
          joursDormant: Number(this.seuils.joursDormant),
        },
      })
      .subscribe({
        next: (parametre) => {
          this.saving.set(false);
          if (parametre.alertes) this.seuils = { ...this.seuils, ...parametre.alertes };
          this.feedback.succes('PARAMETRES.ALERTES.SUCCES');
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err?.error?.error ?? 'PARAMETRES.ALERTES.ERREUR_ENREGISTREMENT');
        },
      });
  }
}
