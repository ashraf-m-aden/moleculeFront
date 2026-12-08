import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CommandeFournisseurService } from 'services/approvisionnement/commande-fournisseur.service';
import { AuthService } from 'services/core/auth.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_GESTION_COMMANDES } from 'core/structure/approvisionnement-roles';
import { STATUT_COMMANDE_LABELS, STATUT_COMMANDE_BADGE } from 'core/structure/commande-fournisseur-labels';
import { CommandeFournisseur, LigneCommandeFournisseur, ProduitLigneCommande } from 'core/types/CommandeFournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ConfirmService } from 'shared/confirm/confirm.service';

@Component({
  selector: 'app-commande-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent],
  templateUrl: './commande-detail.component.html',
})
export class CommandeDetailComponent {
  private readonly commandeService = inject(CommandeFournisseurService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmService = inject(ConfirmService);

  readonly statutLabels = STATUT_COMMANDE_LABELS;
  readonly statutBadge = STATUT_COMMANDE_BADGE;

  readonly commande = signal<CommandeFournisseur | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly working = signal(false);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
  }

  peutGererCommandes(): boolean {
    return hasAnyRole(this.authService.user()?.roles ?? [], ...ROLES_GESTION_COMMANDES);
  }

  nomProduit(ligne: LigneCommandeFournisseur): string {
    return typeof ligne.produit === 'string' ? ligne.produit : (ligne.produit as ProduitLigneCommande).nom;
  }

  nomFournisseur(commande: CommandeFournisseur): string {
    return typeof commande.fournisseur === 'string' ? commande.fournisseur : commande.fournisseur.raisonSociale;
  }

  reliquat(ligne: LigneCommandeFournisseur): number {
    return ligne.quantiteCommandee - ligne.quantiteRecue;
  }

  peutModifier(): boolean {
    return this.commande()?.statut === 'brouillon';
  }

  peutEnvoyer(): boolean {
    return this.commande()?.statut === 'brouillon';
  }

  peutAnnuler(): boolean {
    return ['brouillon', 'envoyee'].includes(this.commande()?.statut ?? '');
  }

  peutClore(): boolean {
    return ['livree', 'partiellement_livree'].includes(this.commande()?.statut ?? '');
  }

  peutReceptionner(): boolean {
    return ['envoyee', 'partiellement_livree'].includes(this.commande()?.statut ?? '');
  }

  charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.commandeService.get(this.id).subscribe({
      next: (commande) => {
        this.commande.set(commande);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('APPROVISIONNEMENT.COMMANDES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  envoyer(): void {
    this.working.set(true);
    this.commandeService.envoyer(this.id).subscribe({
      next: () => {
        this.working.set(false);
        this.charger();
      },
      error: () => this.working.set(false),
    });
  }

  annuler(): void {
    this.confirmService
      .demander({ message: this.translate.instant('APPROVISIONNEMENT.COMMANDES.DETAIL.CONFIRM_ANNULER'), danger: true })
      .subscribe((ok) => {
        if (!ok) return;
        this.working.set(true);
        this.commandeService.annuler(this.id).subscribe({
          next: () => {
            this.working.set(false);
            this.charger();
          },
          error: () => this.working.set(false),
        });
      });
  }

  clore(): void {
    this.confirmService.demander({ message: this.translate.instant('APPROVISIONNEMENT.COMMANDES.DETAIL.CONFIRM_CLORE') }).subscribe((ok) => {
      if (!ok) return;
      this.working.set(true);
      this.commandeService.clore(this.id).subscribe({
        next: () => {
          this.working.set(false);
          this.charger();
        },
        error: () => this.working.set(false),
      });
    });
  }
}
