import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AlerteService } from 'services/alertes/alerte.service';
import { FeedbackService } from 'services/core/feedback.service';
import {
  TYPE_ALERTE_LABELS,
  CRITICITE_ALERTE_LABELS,
  CRITICITE_ALERTE_BADGE,
  STATUT_ALERTE_LABELS,
  STATUT_ALERTE_BADGE,
  TYPE_ALERTE_OPTIONS,
  CRITICITE_ALERTE_OPTIONS,
  lienDocumentAlerte,
} from 'core/structure/alerte-labels';
import { Alerte, StatutAlerte, CriticiteAlerte, TypeAlerte } from 'core/types/Alerte';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';
import { PromptService } from 'shared/prompt/prompt.service';

const LIMITE_PAR_PAGE_DEFAUT = 50;

// Écran de consultation du module Alertes (§11) — première tranche : les 8
// types dont toutes les données existent déjà (voir
// molecule-plus-back/app/services/alertes.js pour le détail de la
// détection). Chaque ligne porte les trois actions explicites de la state
// machine du §11 : « Marquer vue » (nouvelle → vue), « Traiter » (→ traitée,
// aucun motif requis — contrairement à « Ignorer », qui en exige un via
// shared/prompt, même mécanique que l'annulation de vente). Pas de
// transition implicite (ouvrir l'écran ne marque rien "vue" tout seul) : les
// trois états restent sous contrôle explicite de l'opérateur, cohérent avec
// le reste de l'app (confirmations explicites partout, jamais d'effet de
// bord caché).
@Component({
  selector: 'app-alerte-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, PaginationComponent, ActionIconComponent],
  templateUrl: './alerte-list.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './alerte-list.component.scss'],
})
export class AlerteListComponent {
  private readonly alerteService = inject(AlerteService);
  private readonly promptService = inject(PromptService);
  private readonly translate = inject(TranslateService);
  private readonly feedback = inject(FeedbackService);

  readonly marquageEnCours = signal(false);

  readonly typeLabels = TYPE_ALERTE_LABELS;
  readonly criticiteLabels = CRITICITE_ALERTE_LABELS;
  readonly criticiteBadge = CRITICITE_ALERTE_BADGE;
  readonly statutLabels = STATUT_ALERTE_LABELS;
  readonly statutBadge = STATUT_ALERTE_BADGE;
  readonly typeOptions = TYPE_ALERTE_OPTIONS;
  readonly criticiteOptions = CRITICITE_ALERTE_OPTIONS;

  readonly alertes = signal<Alerte[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);
  readonly travailEnCours = signal<string | null>(null);

  readonly vues = ['active', 'traitee', 'ignoree', ''] as const;
  readonly gravites: CriticiteAlerte[] = ['critique', 'haute', 'moyenne', 'basse'];
  readonly repartition = signal<Record<CriticiteAlerte, number>>({ critique: 0, haute: 0, moyenne: 0, basse: 0 });

  /** Par défaut, seules les alertes encore à traiter. */
  filtreStatut: StatutAlerte | 'active' | '' = 'active';
  filtreCriticite: CriticiteAlerte | '' = '';
  filtreType = '';

  constructor() {
    this.charger();
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.charger();
  }

  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.page.set(1);
    this.charger();
  }

  rechercher(): void {
    this.page.set(1);
    this.charger();
  }

  voir(statut: StatutAlerte | 'active' | ''): void {
    this.filtreStatut = statut;
    this.rechercher();
  }

  filtrerCriticite(criticite: CriticiteAlerte | ''): void {
    this.filtreCriticite = criticite;
    this.rechercher();
  }

  total(): number {
    return this.gravites.reduce((s, g) => s + this.repartition()[g], 0);
  }

  /** Une alerte active (pas encore close) peut recevoir les trois actions — une alerte traitée/ignorée reste en lecture seule. */
  estActive(alerte: Alerte): boolean {
    return alerte.statut === 'nouvelle' || alerte.statut === 'vue';
  }

  /** Lien vers le document à l'origine de l'alerte, quand on sait le résoudre — voir alerte-labels.ts. */
  lienDocument(alerte: Alerte): string[] | null {
    return lienDocumentAlerte(alerte);
  }

  marquerVue(alerte: Alerte): void {
    this.travailEnCours.set(alerte._id);
    this.alerteService.marquerVue(alerte._id).subscribe({
      next: (misAJour) => this.remplacer(misAJour),
      error: () => this.travailEnCours.set(null),
    });
  }

  traiter(alerte: Alerte): void {
    this.travailEnCours.set(alerte._id);
    this.alerteService.traiter(alerte._id).subscribe({
      next: (misAJour) => this.remplacer(misAJour),
      error: () => this.travailEnCours.set(null),
    });
  }

  ignorer(alerte: Alerte): void {
    this.promptService
      .demander({
        titre: this.translate.instant('ALERTES.ACTION_IGNORER'),
        message: this.translate.instant('ALERTES.PROMPT_MOTIF_IGNORER'),
      })
      .subscribe((motif) => {
        if (!motif) return;
        this.travailEnCours.set(alerte._id);
        this.alerteService.ignorer(alerte._id, motif).subscribe({
          next: (misAJour) => this.remplacer(misAJour),
          error: () => this.travailEnCours.set(null),
        });
      });
  }

  /** Bascule en masse toutes les "nouvelle" visibles par le rôle vers "vue" — jamais les traitées/ignorées. Opère sur l'ensemble, pas seulement la page affichée. */
  toutMarquerVue(): void {
    this.marquageEnCours.set(true);
    this.alerteService.marquerToutesVues().subscribe({
      next: ({ misesAJour }) => {
        this.marquageEnCours.set(false);
        this.feedback.succes('ALERTES.RESULTAT_TOUT_MARQUER_VUE', { n: misesAJour });
        this.charger();
      },
      error: () => this.marquageEnCours.set(false),
    });
  }

  private remplacer(misAJour: Alerte): void {
    this.alertes.update((liste) => liste.map((a) => (a._id === misAJour._id ? misAJour : a)));
    this.travailEnCours.set(null);
    // Une alerte close quitte la liste « à traiter » et les compteurs suivent.
    if (!this.estActive(misAJour)) this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.alerteService
      .listPagine({
        statut: this.filtreStatut || undefined,
        criticite: this.filtreCriticite || undefined,
        type: (this.filtreType as TypeAlerte) || undefined,
        page: this.page(),
        limite: this.limite(),
      })
      .subscribe({
        next: ({ items, total }) => {
          this.alertes.set(items);
          this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
          this.loading.set(false);
          this.compter();
        },
        error: () => {
          this.error.set('ALERTES.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
  }

  private compter(): void {
    this.alerteService
      .repartition({ statut: this.filtreStatut || undefined, type: (this.filtreType as TypeAlerte) || undefined })
      .subscribe((repartition) => this.repartition.set(repartition));
  }
}
