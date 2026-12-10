import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { CommandeFournisseurService } from 'services/approvisionnement/commande-fournisseur.service';
import { ProduitService } from 'services/referentiel/produit.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { FeedbackService } from 'services/core/feedback.service';
import { CommandeFournisseurInput, LigneCommandeFournisseurInput } from 'core/types/CommandeFournisseur';
import { Produit } from 'core/types/Produit';
import { Fournisseur } from 'core/types/Fournisseur';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

function modeleVide(): CommandeFournisseurInput {
  return {
    fournisseur: '',
    dateLivraisonAttendue: null,
    notes: '',
    lignes: [{ produit: '', quantiteCommandee: 1, prixAchatConvenu: 0 }],
  };
}

@Component({
  selector: 'app-commande-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './commande-form.component.html',
})
export class CommandeFormComponent {
  private readonly commandeService = inject(CommandeFournisseurService);
  private readonly produitService = inject(ProduitService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly feedback = inject(FeedbackService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly produits = signal<Produit[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  idEdition: string | null = null;
  modele: CommandeFournisseurInput = modeleVide();

  constructor() {
    this.produitService.list().subscribe((produits) => this.produits.set(produits));
    this.fournisseurService.list().subscribe((fournisseurs) => this.fournisseurs.set(fournisseurs));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.idEdition = id;
      this.loading.set(true);

      this.commandeService.get(id).subscribe({
        next: (commande) => {
          // Une commande qui n'est plus en brouillon ne se modifie plus (voir
          // backend, PUT /commandes-fournisseur/:id) — ce formulaire ne sait
          // pas afficher autre chose qu'un brouillon éditable, on renvoie
          // donc vers le détail plutôt que d'afficher un formulaire qui
          // échouerait à l'enregistrement.
          if (commande.statut !== 'brouillon') {
            this.router.navigate(['/approvisionnement/commandes', id]);
            return;
          }

          this.modele = {
            fournisseur: typeof commande.fournisseur === 'string' ? commande.fournisseur : commande.fournisseur._id,
            dateLivraisonAttendue: commande.dateLivraisonAttendue ?? null,
            notes: commande.notes ?? '',
            lignes: commande.lignes.map((ligne) => ({
              produit: typeof ligne.produit === 'string' ? ligne.produit : ligne.produit._id,
              quantiteCommandee: ligne.quantiteCommandee,
              prixAchatConvenu: ligne.prixAchatConvenu,
            })),
          };
          this.loading.set(false);
        },
        error: () => {
          this.error.set('APPROVISIONNEMENT.COMMANDES.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
    }
  }

  // Retour à la commande qu'on modifie si on l'éditait (on y revient d'où on
  // vient), à la liste si on en créait une nouvelle (elle n'existait pas encore).
  retourVers(): string | any[] {
    return this.idEdition ? ['/approvisionnement/commandes', this.idEdition] : '/approvisionnement/commandes';
  }

  ajouterLigne(): void {
    this.modele.lignes.push({ produit: '', quantiteCommandee: 1, prixAchatConvenu: 0 });
  }

  supprimerLigne(index: number): void {
    if (this.modele.lignes.length <= 1) return;
    this.modele.lignes.splice(index, 1);
  }

  /**
   * Préremplit le prix convenu avec le dernier prix d'achat connu du produit
   * (PMP, `prixAchatHT`) — un point de départ raisonnable, jamais imposé :
   * si la ligne porte déjà un prix (saisi à la main, ou en modifiant une
   * commande existante), on ne l'écrase pas.
   */
  onProduitSelectionne(ligne: LigneCommandeFournisseurInput, produitId: string): void {
    ligne.produit = produitId;
    if (ligne.prixAchatConvenu) return;

    const produit = this.produits().find((p) => p._id === produitId);
    if (produit?.prixAchatHT) {
      ligne.prixAchatConvenu = produit.prixAchatHT;
    }
  }

  totalLigne(ligne: LigneCommandeFournisseurInput): number {
    return (ligne.quantiteCommandee || 0) * (ligne.prixAchatConvenu || 0);
  }

  totalCommande(): number {
    return this.modele.lignes.reduce((somme, ligne) => somme + this.totalLigne(ligne), 0);
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    const requete = this.idEdition
      ? this.commandeService.update(this.idEdition, this.modele)
      : this.commandeService.create(this.modele);

    requete.subscribe({
      next: (commande) => {
        this.feedback.succes(this.idEdition ? 'APPROVISIONNEMENT.COMMANDES.FORM.SUCCES_MODIFICATION' : 'APPROVISIONNEMENT.COMMANDES.FORM.SUCCES_CREATION');
        this.router.navigate(['/approvisionnement/commandes', commande._id]);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'APPROVISIONNEMENT.COMMANDES.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
