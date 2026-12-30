import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { PilotageService } from 'services/pilotage/pilotage.service';
import { jourLocal } from 'core/structure/jour';
import { RAYON_LABELS } from 'core/structure/produit-labels';
import { Activite, Pilotage } from 'core/types/Pilotage';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { BarresComponent, Barre } from 'shared/graph/barres.component';

@Component({
  selector: 'app-pilotage',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, BarresComponent],
  templateUrl: './pilotage.component.html',
  styleUrls: ['../../shared/styles/ecrans.scss', './pilotage.component.scss'],
})
export class PilotageComponent {
  private readonly pilotageService = inject(PilotageService);
  private readonly roles = inject(AuthService).user()?.roles ?? [];
  private requete?: Subscription;

  /** Le comptable lit le pilotage sans avoir accès à ces écrans. */
  readonly voitLesLots = hasModuleAccess(this.roles, ModuleName.STOCK_LOTS);
  readonly ouvreLesProduits = hasModuleAccess(this.roles, ModuleName.REFERENTIEL, 'ecriture');

  readonly rayonLabels = RAYON_LABELS;
  readonly periodes = [
    { cle: 'aujourdhui', debut: jourLocal() },
    { cle: 'semaine', debut: jourLocal(6) },
    { cle: 'mois', debut: jourLocal(29) },
    { cle: 'annee', debut: jourLocal(364) },
  ];

  debut = jourLocal(29);
  fin = jourLocal();

  readonly donnees = signal<Pilotage | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /** Au-delà de deux mois, les jours sont regroupés par mois pour rester lisibles. */
  readonly parMois = computed(() => (this.donnees()?.jours.length ?? 0) > 62);

  readonly barresJours = computed<Barre[]>(() => {
    const jours = this.donnees()?.jours ?? [];
    if (this.parMois()) {
      const mois = new Map<string, number>();
      for (const j of jours) mois.set(j.jour.slice(0, 7), (mois.get(j.jour.slice(0, 7)) ?? 0) + j.ca);
      return [...mois].map(([cle, valeur]) => {
        const libelle = `${cle.slice(5)}/${cle.slice(0, 4)}`;
        return { repere: cle.slice(5), libelle, valeur };
      });
    }
    // Un repère sur `pas` seulement, pour que les dates ne se chevauchent pas.
    const pas = Math.ceil(jours.length / 10);
    return jours.map((j, i) => ({
      repere: i % pas === 0 ? formatDate(j.jour, 'dd/MM', 'en-US') : '',
      libelle: formatDate(j.jour, 'dd/MM/yyyy', 'en-US'),
      valeur: j.ca,
    }));
  });

  readonly barresHeures = computed<Barre[]>(() => {
    const heures = this.donnees()?.heures ?? [];
    const actives = heures.filter((h) => h.ca > 0).map((h) => h.heure);
    if (!actives.length) return [];
    return heures
      .slice(Math.min(...actives), Math.max(...actives) + 1)
      .map((h) => ({ repere: `${h.heure}h`, libelle: `${h.heure}h - ${h.heure + 1}h`, valeur: h.ca }));
  });

  constructor() {
    this.charger();
  }

  choisir(debut: string): void {
    this.debut = debut;
    this.fin = jourLocal();
    this.charger();
  }

  /**
   * Évolution par rapport à la période précédente, `null` sans base de
   * comparaison. Un objet, pour qu'un « 0 % » ne passe pas pour une absence.
   */
  evolution(cle: keyof Activite, d: Pilotage): { pct: number } | null {
    const avant = d.precedente[cle] ?? 0;
    const maintenant = d.activite[cle] ?? 0;
    return avant ? { pct: Math.round(((maintenant - avant) / Math.abs(avant)) * 100) } : null;
  }

  /** Largeur d'une jauge, rapportée à la plus grande valeur de la liste. */
  largeur(valeur: number, liste: { ca: number }[]): number {
    const max = Math.max(0, ...liste.map((l) => l.ca));
    return max ? Math.max(0, (valeur / max) * 100) : 0;
  }

  charger(): void {
    if (!this.debut || !this.fin || this.debut > this.fin) return;
    this.loading.set(true);
    this.error.set(null);
    // La période a changé : la réponse encore attendue ne doit plus s'afficher.
    this.requete?.unsubscribe();
    this.requete = this.pilotageService.indicateurs(this.debut, this.fin).subscribe({
      next: (donnees) => {
        this.donnees.set(donnees);
        this.loading.set(false);
      },
      error: () => {
        this.donnees.set(null);
        this.error.set('PILOTAGE.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
