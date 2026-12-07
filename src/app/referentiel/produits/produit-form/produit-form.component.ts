import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ProduitService } from 'services/referentiel/produit.service';
import { FournisseurService } from 'services/referentiel/fournisseur.service';
import { FeedbackService } from 'services/core/feedback.service';
import { ProduitInput } from 'core/types/Produit';
import { Fournisseur } from 'core/types/Fournisseur';
import { RAYON_OPTIONS, LISTE_REGLEMENTAIRE_OPTIONS } from 'core/structure/produit-labels';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';

function modeleVide(): ProduitInput {
  return {
    nom: '',
    dci: '',
    dosage: '',
    formeGalenique: '',
    conditionnement: '',
    uniteAchat: '',
    uniteStock: '',
    uniteDelivrance: '',
    facteurConversion: 1,
    codeBarre: '',
    codeInterne: '',
    classeTherapeutique: '',
    rayon: 'medicament',
    groupeGenerique: '',
    ordonnanceObligatoire: false,
    listeReglementaire: 'hors_liste',
    renouvellementAutorise: true,
    chaineDuFroid: false,
    conditionsConservation: '',
    prixAchatHT: undefined,
    coefficient: undefined,
    prixVenteTTC: undefined,
    tauxTVA: 0,
    stockMinimum: 0,
    stockMaximum: undefined,
    quantiteReassort: undefined,
    fournisseurPrefere: null,
    indispensable: false,
  };
}

@Component({
  selector: 'app-produit-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent],
  templateUrl: './produit-form.component.html',
})
export class ProduitFormComponent {
  private readonly produitService = inject(ProduitService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly feedback = inject(FeedbackService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly rayonOptions = RAYON_OPTIONS;
  readonly listeOptions = LISTE_REGLEMENTAIRE_OPTIONS;

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  idEdition: string | null = null;
  modele: ProduitInput = modeleVide();

  constructor() {
    this.fournisseurService.list().subscribe((fournisseurs) => this.fournisseurs.set(fournisseurs));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.idEdition = id;
      this.loading.set(true);

      this.produitService.get(id).subscribe({
        next: (produit) => {
          this.modele = produit;
          this.loading.set(false);
        },
        error: () => {
          this.error.set('REFERENTIEL.PRODUITS.ERREUR_CHARGEMENT');
          this.loading.set(false);
        },
      });
    }
  }

  submit(): void {
    this.saving.set(true);
    this.error.set(null);

    const requete = this.idEdition
      ? this.produitService.update(this.idEdition, this.modele)
      : this.produitService.create(this.modele);

    requete.subscribe({
      next: () => {
        this.feedback.succes(this.idEdition ? 'REFERENTIEL.PRODUITS.FORM.SUCCES_MODIFICATION' : 'REFERENTIEL.PRODUITS.FORM.SUCCES_CREATION');
        this.router.navigate(['/referentiel/produits']);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'REFERENTIEL.PRODUITS.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
