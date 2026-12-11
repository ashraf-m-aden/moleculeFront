import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LotService } from 'services/stock-lots/lot.service';
import { MouvementStockService } from 'services/stock-lots/mouvement-stock.service';
import { STATUT_LOT_LABELS, STATUT_LOT_BADGE } from 'core/structure/lot-labels';
import { EMPLACEMENT_LABELS } from 'core/structure/emplacement-labels';
import { TYPE_MOUVEMENT_LABELS } from 'core/structure/mouvement-stock-labels';
import { joursAvantPeremption, classeBandeauPeremption } from 'core/structure/peremption';
import { Lot, ProduitLot } from 'core/types/Lot';
import { MouvementStock } from 'core/types/MouvementStock';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { PaginationComponent } from 'shared/pagination/pagination.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';
import { PromptService } from 'shared/prompt/prompt.service';
import { AuthService } from 'services/core/auth.service';
import { FeedbackService } from 'services/core/feedback.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_DECLARATION_RAPPEL } from 'core/structure/stock-lots-roles';
import { TranslateService } from '@ngx-translate/core';

const LIMITE_PAR_PAGE_DEFAUT = 10;

/** Catégorie visuelle d'un mouvement dans la timeline — distincte de son `type` métier : un ajustement reste "ajustement" quel que soit son signe, les autres suivent simplement le signe de la quantité. */
type CategorieMouvement = 'entree' | 'sortie' | 'ajustement';

@Component({
  selector: 'app-lot-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    AideBoutonComponent,
    RetourBoutonComponent,
    PaginationComponent,
    ActionIconComponent,
  ],
  templateUrl: './lot-detail.component.html',
  styleUrl: './lot-detail.component.scss',
})
export class LotDetailComponent {
  private readonly lotService = inject(LotService);
  private readonly mouvementService = inject(MouvementStockService);
  private readonly route = inject(ActivatedRoute);
  private readonly promptService = inject(PromptService);
  private readonly authService = inject(AuthService);
  private readonly feedback = inject(FeedbackService);
  private readonly translate = inject(TranslateService);

  readonly statutLabels = STATUT_LOT_LABELS;
  readonly statutBadge = STATUT_LOT_BADGE;
  readonly emplacementLabels = EMPLACEMENT_LABELS;
  readonly typeMouvementLabels = TYPE_MOUVEMENT_LABELS;

  readonly lot = signal<Lot | null>(null);
  readonly mouvements = signal<MouvementStock[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly rappelEnCours = signal(false);

  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly totalMouvements = signal(0);
  readonly limite = signal(LIMITE_PAR_PAGE_DEFAUT);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.chargerLot();
    this.chargerMouvements();
  }

  changerPage(page: number): void {
    this.page.set(page);
    this.chargerMouvements();
  }

  changerLimite(limite: number): void {
    this.limite.set(limite);
    this.page.set(1);
    this.chargerMouvements();
  }

  /** Seul le titulaire déclare un rappel — même liste que `requireRoles("TITULAIRE")` côté serveur. */
  peutDeclarerRappel(): boolean {
    return hasAnyRole(this.authService.user()?.roles ?? [], ...ROLES_DECLARATION_RAPPEL);
  }

  /**
   * Un rappel ne se déclare qu'une fois, et pas sur un lot qui a déjà quitté
   * le stock : le serveur renvoie 409 dans les deux cas, autant ne pas
   * proposer le bouton. Volontairement pas de "lever le rappel" : un rappel
   * sanitaire n'est pas une case à décocher (voir §17).
   */
  rappelPossible(lot: Lot): boolean {
    return !lot.rappel && lot.statut !== 'detruit' && lot.statut !== 'retourne';
  }

  nomDeclarant(lot: Lot): string {
    const declare = lot.rappel?.declarePar;
    if (!declare) return '—';
    return typeof declare === 'string' ? declare : declare.name;
  }

  declarerRappel(lot: Lot): void {
    this.promptService
      .demander({
        titre: this.translate.instant('STOCK_LOTS.LOTS.DETAIL.RAPPEL_ACTION'),
        message: this.translate.instant('STOCK_LOTS.LOTS.DETAIL.RAPPEL_PROMPT'),
      })
      .subscribe((motif) => {
        if (!motif) return;
        this.rappelEnCours.set(true);
        this.lotService.declarerRappel(lot._id, motif).subscribe({
          next: (misAJour) => {
            this.rappelEnCours.set(false);
            this.lot.set(misAJour);
            this.feedback.succes('STOCK_LOTS.LOTS.DETAIL.RAPPEL_SUCCES');
          },
          error: (err) => {
            this.rappelEnCours.set(false);
            this.error.set(err?.error?.error ?? 'STOCK_LOTS.LOTS.DETAIL.RAPPEL_ERREUR');
          },
        });
      });
  }

  produitDe(lot: Lot): ProduitLot {
    return lot.produit as ProduitLot;
  }

  nomFournisseur(lot: Lot): string {
    if (!lot.fournisseur) return '—';
    return typeof lot.fournisseur === 'string' ? lot.fournisseur : lot.fournisseur.raisonSociale;
  }

  nomUtilisateur(mouvement: MouvementStock): string {
    return typeof mouvement.utilisateur === 'string' ? mouvement.utilisateur : mouvement.utilisateur.name;
  }

  joursAvantPeremption(lot: Lot): number | null {
    return joursAvantPeremption(lot.datePeremption);
  }

  classeBandeauPeremption(jours: number | null): 'ok' | 'warning' | 'danger' | null {
    return classeBandeauPeremption(jours);
  }

  categorieMouvement(mouvement: MouvementStock): CategorieMouvement {
    if (mouvement.type === 'ajustement_inventaire') return 'ajustement';
    return mouvement.quantite > 0 ? 'entree' : 'sortie';
  }

  clePeremption(jours: number): string {
    return jours < 0 ? 'STOCK_LOTS.LOTS.DETAIL.PEREMPTION_DEPUIS' : 'STOCK_LOTS.LOTS.DETAIL.PEREMPTION_DANS';
  }

  joursAffiches(jours: number): number {
    return Math.abs(jours);
  }

  /** Lien vers le document d'origine du mouvement, quand on sait le résoudre (CommandeFournisseur ou Vente à ce jour). */
  lienDocument(mouvement: MouvementStock): string[] | null {
    if (mouvement.documentType === 'CommandeFournisseur' && mouvement.documentId) {
      return ['/approvisionnement/commandes', mouvement.documentId];
    }
    if (mouvement.documentType === 'Vente' && mouvement.documentId) {
      return ['/vente-caisse/ventes', mouvement.documentId];
    }
    return null;
  }

  private chargerLot(): void {
    this.loading.set(true);
    this.error.set(null);

    this.lotService.get(this.id).subscribe({
      next: (lot) => {
        this.lot.set(lot);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  private chargerMouvements(): void {
    this.mouvementService.listPagine({ lot: this.id, page: this.page(), limite: this.limite() }).subscribe({
      next: ({ items, total }) => {
        this.mouvements.set(items);
        this.totalMouvements.set(total);
        this.totalPages.set(Math.max(1, Math.ceil(total / this.limite())));
      },
      error: () => this.error.set('STOCK_LOTS.LOTS.ERREUR_CHARGEMENT'),
    });
  }
}
