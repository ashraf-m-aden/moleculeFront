import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { InventaireService } from 'services/stock-lots/inventaire.service';
import { ProduitService } from 'services/referentiel/produit.service';
import { FeedbackService } from 'services/core/feedback.service';
import { Produit } from 'core/types/Produit';
import { LigneComptageInput } from 'core/types/Inventaire';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ImportFichierComponent, LigneFichier } from 'shared/import-fichier/import-fichier.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

interface LigneComptageFormulaire {
  produitId: string;
  numeroLot: string;
  quantiteComptee: number | null;
}

const COLONNES_MODELE_INVENTAIRE = ['produit', 'codeBarre', 'numeroLot', 'quantiteComptee'];

type StatutLigneImportee = 'rapprochee' | 'ambigue' | 'non_trouvee' | 'ignoree';

interface LigneImporteeInventaire {
  produitTexte: string;
  statut: StatutLigneImportee;
  produitId: string | null;
  numeroLot: string;
  quantiteComptee: number | null;
}

@Component({
  selector: 'app-inventaire-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ImportFichierComponent, ActionIconComponent],
  templateUrl: './inventaire-form.component.html',
})
export class InventaireFormComponent {
  private readonly inventaireService = inject(InventaireService);
  private readonly produitService = inject(ProduitService);
  private readonly feedback = inject(FeedbackService);
  private readonly router = inject(Router);

  readonly produits = signal<Produit[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly erreurImport = signal(false);
  readonly lignesImportees = signal<LigneImporteeInventaire[]>([]);
  readonly colonnesModeleInventaire = COLONNES_MODELE_INVENTAIRE;

  lignes: LigneComptageFormulaire[] = [this.ligneVide()];

  constructor() {
    this.produitService.list().subscribe((produits) => this.produits.set(produits));
  }

  private ligneVide(): LigneComptageFormulaire {
    return { produitId: '', numeroLot: '', quantiteComptee: null };
  }

  ajouterLigne(): void {
    this.lignes.push(this.ligneVide());
  }

  supprimerLigne(index: number): void {
    if (this.lignes.length <= 1) return;
    this.lignes.splice(index, 1);
  }

  // ---------- Import Excel : rapprochement contre tout le catalogue ----------
  // Contrairement à la réception (rapprochée seulement contre les lignes de
  // LA commande), l'inventaire n'a pas de périmètre restreint : le comptage
  // peut porter sur n'importe quel produit du référentiel.

  private normaliser(texte: string): string {
    return texte
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private texteCellule(valeur: string | number | Date | undefined): string {
    if (valeur == null || valeur instanceof Date) return '';
    return String(valeur).trim();
  }

  private nombreCellule(valeur: string | number | Date | undefined): number | null {
    if (typeof valeur === 'number') return valeur;
    if (typeof valeur === 'string' && valeur.trim()) {
      const n = Number(valeur.trim().replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    }
    return null;
  }

  private rapprocherProduit(brut: LigneFichier): { produitId: string | null; statut: StatutLigneImportee } {
    const codeBrut = this.normaliser(this.texteCellule(brut['codeBarre']));
    if (codeBrut) {
      const candidats = this.produits().filter(
        (p) => this.normaliser(p.codeBarre ?? '') === codeBrut || this.normaliser(p.codeInterne) === codeBrut,
      );
      if (candidats.length === 1) return { produitId: candidats[0]._id, statut: 'rapprochee' };
      if (candidats.length > 1) return { produitId: null, statut: 'ambigue' };
    }

    const nomBrut = this.normaliser(this.texteCellule(brut['produit']));
    if (!nomBrut) return { produitId: null, statut: 'non_trouvee' };

    const exacts = this.produits().filter((p) => this.normaliser(p.nom) === nomBrut);
    if (exacts.length === 1) return { produitId: exacts[0]._id, statut: 'rapprochee' };
    if (exacts.length > 1) return { produitId: null, statut: 'ambigue' };

    const partiels = this.produits().filter((p) => {
      const nom = this.normaliser(p.nom);
      return nom.includes(nomBrut) || nomBrut.includes(nom);
    });
    if (partiels.length === 1) return { produitId: partiels[0]._id, statut: 'rapprochee' };
    if (partiels.length > 1) return { produitId: null, statut: 'ambigue' };

    return { produitId: null, statut: 'non_trouvee' };
  }

  surFichierImporte(lignesBrutes: LigneFichier[]): void {
    this.erreurImport.set(false);
    this.lignesImportees.set(
      lignesBrutes.map((brut) => {
        const { produitId, statut } = this.rapprocherProduit(brut);
        return {
          produitTexte: this.texteCellule(brut['produit']),
          statut,
          produitId,
          numeroLot: this.texteCellule(brut['numeroLot']),
          quantiteComptee: this.nombreCellule(brut['quantiteComptee']),
        };
      }),
    );
  }

  /** Appelée par le <select> "Associer à…" — `null` signifie "ignorer cette ligne". */
  associerLigneImportee(ligneImportee: LigneImporteeInventaire, produitId: string | null): void {
    ligneImportee.produitId = produitId;
    ligneImportee.statut = produitId === null ? 'ignoree' : 'rapprochee';
  }

  /**
   * Pousse les lignes rapprochées (ou explicitement ignorées) dans le
   * tableau manuel — mais ne vide jamais une ligne encore ambiguë/non
   * trouvée sans que le pharmacien l'ait traitée : elle reste affichée pour
   * correction. Une version précédente de cette logique (écran de
   * réception) effaçait tout le tableau d'un coup, perdant silencieusement
   * les lignes non résolues — corrigé ici dès la conception.
   */
  validerImport(): void {
    const restantes: LigneImporteeInventaire[] = [];
    for (const li of this.lignesImportees()) {
      if (li.produitId !== null) {
        this.lignes.push({ produitId: li.produitId, numeroLot: li.numeroLot, quantiteComptee: li.quantiteComptee });
      } else if (li.statut !== 'ignoree') {
        restantes.push(li);
      }
    }
    this.lignes = this.lignes.filter((l) => l.produitId || l.numeroLot || l.quantiteComptee !== null);
    if (this.lignes.length === 0) this.lignes.push(this.ligneVide());
    this.lignesImportees.set(restantes);
  }

  submit(): void {
    const lignes: LigneComptageInput[] = this.lignes
      .filter((l) => l.produitId && l.numeroLot.trim())
      .map((l) => ({ produit: l.produitId, numeroLot: l.numeroLot.trim(), quantiteComptee: Number(l.quantiteComptee) }));

    if (lignes.length === 0) {
      this.error.set('STOCK_LOTS.INVENTAIRES.FORM.ERREUR_AUCUNE_LIGNE');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.inventaireService.creer({ lignes }).subscribe({
      next: (inventaire) => {
        this.feedback.succes('STOCK_LOTS.INVENTAIRES.FORM.SUCCES_ENREGISTREMENT');
        this.router.navigate(['/stock-lots/inventaires', inventaire._id]);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'STOCK_LOTS.INVENTAIRES.FORM.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
