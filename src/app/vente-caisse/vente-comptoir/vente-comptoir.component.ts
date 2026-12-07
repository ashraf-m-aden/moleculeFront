import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ProduitService } from 'services/referentiel/produit.service';
import { TypePaiementService } from 'services/vente-caisse/type-paiement.service';
import { VenteService } from 'services/vente-caisse/vente.service';
import { Produit } from 'core/types/Produit';
import { TypePaiement, CODE_ESPECES } from 'core/types/TypePaiement';
import { VenteInput } from 'core/types/Vente';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';

interface LigneCaisse {
  produit: Produit;
  quantite: number;
  motifOrdonnance: string;
}

interface LignePaiementCaisse {
  typePaiement: string;
  montant: number | null;
  montantRecu: number | null;
}

// L'écran principal du module (§8.2 : "le cœur du produit"). Recherche
// produit → panier de lignes → paiement (potentiellement mixte, §8.2.6) →
// POST /ventes. Le FEFO et les contrôles réglementaires (stupéfiant,
// ordonnance) sont entièrement décidés côté serveur — cet écran ne fait que
// collecter produit + quantité, jamais de lot : voir
// molecule-plus-back/app/routes/vente.js.
@Component({
  selector: 'app-vente-comptoir',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent],
  templateUrl: './vente-comptoir.component.html',
})
export class VenteComptoirComponent {
  private readonly produitService = inject(ProduitService);
  private readonly typePaiementService = inject(TypePaiementService);
  private readonly venteService = inject(VenteService);
  private readonly router = inject(Router);

  readonly resultatsRecherche = signal<Produit[]>([]);
  readonly typesPaiement = signal<TypePaiement[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  recherche = '';
  lignes: LigneCaisse[] = [];
  paiements: LignePaiementCaisse[] = [];

  constructor() {
    this.typePaiementService.list().subscribe((types) => this.typesPaiement.set(types));
  }

  rechercher(): void {
    if (!this.recherche.trim()) {
      this.resultatsRecherche.set([]);
      return;
    }
    // enabled:true — un produit désactivé (discontinué) ne doit jamais pouvoir être vendu au comptoir,
    // même s'il lui reste du stock sur un lot actif.
    this.produitService.list({ q: this.recherche, enabled: true }).subscribe((produits) => this.resultatsRecherche.set(produits.slice(0, 10)));
  }

  ajouterProduit(produit: Produit): void {
    const existante = this.lignes.find((l) => l.produit._id === produit._id);
    if (existante) {
      existante.quantite += 1;
    } else {
      this.lignes.push({ produit, quantite: 1, motifOrdonnance: '' });
    }
    this.recherche = '';
    this.resultatsRecherche.set([]);
  }

  supprimerLigne(index: number): void {
    this.lignes.splice(index, 1);
  }

  totalLigne(ligne: LigneCaisse): number {
    return ligne.quantite * (ligne.produit.prixVenteTTC ?? 0);
  }

  total(): number {
    return Math.round(this.lignes.reduce((somme, l) => somme + this.totalLigne(l), 0));
  }

  ajouterPaiement(): void {
    this.paiements.push({ typePaiement: '', montant: null, montantRecu: null });
  }

  supprimerPaiement(index: number): void {
    this.paiements.splice(index, 1);
  }

  estEspeces(typePaiementId: string): boolean {
    const type = this.typesPaiement().find((t) => t._id === typePaiementId);
    return type?.code === CODE_ESPECES;
  }

  /** Rendu à donner au client pour une ligne espèces — null tant que montantRecu n'a pas de sens ou est insuffisant. */
  rendu(ligne: LignePaiementCaisse): number | null {
    if (!this.estEspeces(ligne.typePaiement) || ligne.montantRecu == null || ligne.montant == null) return null;
    const diff = ligne.montantRecu - ligne.montant;
    return diff >= 0 ? diff : null;
  }

  totalPaiements(): number {
    return Math.round(this.paiements.reduce((somme, p) => somme + (p.montant ?? 0), 0));
  }

  /**
   * Remplit automatiquement le montant restant à payer dans la dernière ligne ajoutée — simple
   * confort de saisie, pas une validation. Ne s'applique qu'à la dernière ligne elle-même (`index`
   * vérifié) : sinon, focuser n'importe quelle ligne pour la corriger réécrirait silencieusement le
   * montant d'une AUTRE ligne (la dernière) que le caissier n'a pas touchée.
   */
  completerDernierMontant(index: number): void {
    if (this.paiements.length === 0 || index !== this.paiements.length - 1) return;
    const derniere = this.paiements[this.paiements.length - 1];
    const resteAvant = this.paiements.slice(0, -1).reduce((s, p) => s + (p.montant ?? 0), 0);
    derniere.montant = Math.max(this.total() - resteAvant, 0);
  }

  ligneValide(ligne: LigneCaisse): boolean {
    if (!Number.isInteger(ligne.quantite) || ligne.quantite <= 0) return false;
    if (ligne.produit.ordonnanceObligatoire && !ligne.motifOrdonnance.trim()) return false;
    return true;
  }

  peutValider(): boolean {
    return (
      this.lignes.length > 0 &&
      this.lignes.every((l) => this.ligneValide(l)) &&
      this.paiements.length > 0 &&
      this.paiements.every((p) => p.typePaiement && p.montant != null && p.montant >= 0) &&
      this.totalPaiements() === this.total() &&
      !this.saving()
    );
  }

  valider(): void {
    const payload: VenteInput = {
      lignes: this.lignes.map((l) => ({
        produit: l.produit._id,
        quantite: l.quantite,
        ...(l.produit.ordonnanceObligatoire ? { motifOrdonnance: l.motifOrdonnance } : {}),
      })),
      paiements: this.paiements.map((p) => ({
        typePaiement: p.typePaiement,
        montant: Number(p.montant),
        ...(p.montantRecu != null ? { montantRecu: Number(p.montantRecu) } : {}),
      })),
    };

    this.saving.set(true);
    this.error.set(null);

    this.venteService.creer(payload).subscribe({
      next: (vente) => this.router.navigate(['/vente-caisse/ventes', vente._id]),
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'VENTE_CAISSE.COMPTOIR.ERREUR_VENTE');
      },
    });
  }
}
