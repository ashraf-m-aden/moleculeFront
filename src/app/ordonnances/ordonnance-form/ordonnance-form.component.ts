import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { OrdonnanceService } from 'services/ordonnances/ordonnance.service';
import { ProduitService } from 'services/referentiel/produit.service';
import { FeedbackService } from 'services/core/feedback.service';
import { OrdonnanceInput, LigneOrdonnanceInput } from 'core/types/Ordonnance';
import { Produit } from 'core/types/Produit';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

function modeleVide(): OrdonnanceInput {
  return {
    prescripteurNom: '',
    prescripteurSpecialite: '',
    prescripteurEtablissement: '',
    prescripteurNumeroOrdre: '',
    patientNom: '',
    patientAge: null,
    patientPoidsKg: null,
    datePrescription: new Date().toISOString().slice(0, 10),
    dureeTraitementJours: null,
    renouvellementsAutorises: 0,
    lignes: [{ produitPrescrit: '', posologie: '', dureeJours: null, quantitePrescrite: 1 }],
  };
}

// Toujours une création — contrairement à commande-form, pas de mode édition :
// une ordonnance déjà enregistrée ne se modifie plus, seule la délivrance
// (ordonnance-detail) fait évoluer son état (§9.2, "le client revient, on
// reprend l'ordonnance là où elle en était" — jamais en réécrivant les
// lignes prescrites).
@Component({
  selector: 'app-ordonnance-form',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './ordonnance-form.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './ordonnance-form.component.scss'],
})
export class OrdonnanceFormComponent {
  private readonly ordonnanceService = inject(OrdonnanceService);
  private readonly produitService = inject(ProduitService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialogRef = inject(MatDialogRef<OrdonnanceFormComponent>);

  readonly produits = signal<Produit[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  modele: OrdonnanceInput = modeleVide();

  constructor() {
    this.produitService.list().subscribe((produits) => this.produits.set(produits));
  }

  ajouterLigne(): void {
    this.modele.lignes.push({ produitPrescrit: '', posologie: '', dureeJours: null, quantitePrescrite: 1 });
  }

  supprimerLigne(index: number): void {
    if (this.modele.lignes.length <= 1) return;
    this.modele.lignes.splice(index, 1);
  }

  nomProduit(id: string): string {
    const produit = this.produits().find((p) => p._id === id);
    return produit ? `${produit.nom} (${produit.codeInterne})` : '';
  }

  /** Produits du même groupe générique que la ligne, pour suggérer une substitution de bonne foi — jamais imposé. */
  candidatsSubstitution(ligne: LigneOrdonnanceInput): Produit[] {
    const produit = this.produits().find((p) => p._id === ligne.produitPrescrit);
    if (!produit?.groupeGenerique) return [];
    return this.produits().filter((p) => p._id !== produit._id && p.groupeGenerique === produit.groupeGenerique);
  }

  fermer(): void {
    this.dialogRef.close();
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    this.ordonnanceService.creer(this.modele).subscribe({
      next: (ordonnance) => {
        this.feedback.succes('ORDONNANCES.FORM.SUCCES_CREATION');
        this.dialogRef.close(ordonnance);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'ORDONNANCES.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
