import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { VenteService } from 'services/vente-caisse/vente.service';
import { AuthService } from 'services/core/auth.service';
import { ParametreService } from 'services/parametres/parametre.service';
import { PromptService } from 'shared/prompt/prompt.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_ANNULATION_VENTE } from 'core/structure/vente-caisse-roles';
import { Vente, LigneVente, ProduitLigneVente, PaiementVente, LotLigneVente } from 'core/types/Vente';
import { TypePaiement } from 'core/types/TypePaiement';
import { CHAMPS_PRISE_EN_CHARGE, LIBELLES_CHAMPS } from 'core/types/TiersPayant';
import { Parametre } from 'core/types/Parametre';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

@Component({
  selector: 'app-vente-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './vente-detail.component.html',
  styleUrl: './vente-detail.component.scss',
})
export class VenteDetailComponent {
  private readonly venteService = inject(VenteService);
  private readonly authService = inject(AuthService);
  private readonly parametreService = inject(ParametreService);
  private readonly promptService = inject(PromptService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);

  readonly vente = signal<Vente | null>(null);
  readonly parametre = signal<Parametre | null>(null);
  readonly loading = signal(false);
  readonly working = signal(false);
  readonly error = signal<string | null>(null);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
    // Simple en-tête d'enseigne sur le reçu — non bloquant : une erreur ici (rare, GET
    // /parametres n'est gardé que par `auth`) ne doit jamais empêcher de voir la vente.
    this.parametreService.get().subscribe({ next: (p) => this.parametre.set(p), error: () => {} });
  }

  peutAnnuler(): boolean {
    return this.vente()?.statut === 'finalisee' && hasAnyRole(this.authService.user()?.roles ?? [], ...ROLES_ANNULATION_VENTE);
  }

  nomProduit(ligne: LigneVente): string {
    return typeof ligne.produit === 'string' ? ligne.produit : (ligne.produit as ProduitLigneVente).nom;
  }

  readonly champsPec = CHAMPS_PRISE_EN_CHARGE;
  readonly libellesPec = LIBELLES_CHAMPS;

  nomOrganisme(vente: Vente): string {
    const organisme = vente.tiersPayant?.organisme;
    return typeof organisme === 'object' ? organisme.nom : '';
  }

  nomTypePaiement(paiement: PaiementVente): string {
    return typeof paiement.typePaiement === 'string' ? paiement.typePaiement : (paiement.typePaiement as TypePaiement).nom;
  }

  nomUtilisateur(vente: Vente): string {
    return typeof vente.utilisateur === 'string' ? vente.utilisateur : vente.utilisateur.name;
  }

  posteDe(vente: Vente): string | null {
    return typeof vente.sessionCaisse === 'string' ? null : vente.sessionCaisse.poste;
  }

  numeroLot(ligneLot: LotLigneVente): string {
    return typeof ligneLot.lot === 'string' ? ligneLot.lot : ligneLot.lot.numeroLot;
  }

  lienLot(ligneLot: LotLigneVente): string[] | null {
    const id = typeof ligneLot.lot === 'string' ? ligneLot.lot : ligneLot.lot._id;
    return id ? ['/stock-lots/lots', id] : null;
  }

  rendu(paiement: PaiementVente): number | null {
    if (paiement.montantRecu == null) return null;
    const diff = paiement.montantRecu - paiement.montant;
    return diff >= 0 ? diff : null;
  }

  imprimer(): void {
    window.print();
  }

  annuler(): void {
    this.promptService
      .demander({
        titre: this.translate.instant('VENTE_CAISSE.VENTES.DETAIL.ACTION_ANNULER'),
        message: this.translate.instant('VENTE_CAISSE.VENTES.DETAIL.PROMPT_MOTIF_ANNULATION'),
        confirmerLabel: this.translate.instant('VENTE_CAISSE.VENTES.DETAIL.ACTION_ANNULER'),
      })
      .subscribe((motif) => {
        if (!motif) return;

        this.working.set(true);
        this.venteService.annuler(this.id, motif).subscribe({
          next: () => {
            this.working.set(false);
            this.charger();
          },
          error: (err) => {
            this.working.set(false);
            this.error.set(err?.error?.error ?? 'VENTE_CAISSE.VENTES.DETAIL.ERREUR_ANNULATION');
          },
        });
      });
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.venteService.get(this.id).subscribe({
      next: (vente) => {
        this.vente.set(vente);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('VENTE_CAISSE.VENTES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
