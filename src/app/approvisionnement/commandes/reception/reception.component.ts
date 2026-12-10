import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { CommandeFournisseurService } from 'services/approvisionnement/commande-fournisseur.service';
import { EMPLACEMENT_OPTIONS, EMPLACEMENT_LABELS } from 'core/structure/emplacement-labels';
import { CommandeFournisseur, LigneCommandeFournisseur, ProduitLigneCommande } from 'core/types/CommandeFournisseur';
import { Emplacement } from 'core/types/MouvementStock';
import { ReceptionInput, ReceptionResultat, MotifRefusLigne } from 'core/types/Reception';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ImportFichierComponent, LigneFichier } from 'shared/import-fichier/import-fichier.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

// Seuils identiques à ceux appliqués côté serveur (commande-fournisseur.js) —
// recalculés ici seulement pour afficher l'avertissement/la case de
// confirmation avant soumission, jamais pour décider seuls : le serveur
// refuse réellement la ligne si le seuil n'est pas respecté et pas
// explicitement contourné.
const SEUIL_REFUS_PEREMPTION_JOURS = 180;

interface LotFormulaire {
  numeroLot: string;
  datePeremption: string | null;
  prixAchatReel: number;
  emplacement: Emplacement;
  quantite: number;
  /** Décochée seulement si le pharmacien constate un problème — défaut conforme. */
  chaineDuFroidRespectee: boolean;
  etatConforme: boolean;
  /** Contournement explicite et tracé du refus de péremption trop courte — jamais vrai par défaut. */
  accepterPeremptionCourte: boolean;
}

interface LigneReceptionFormulaire {
  produit: ProduitLigneCommande;
  reliquat: number;
  lots: LotFormulaire[];
}

// En-tÃªtes attendus du fichier Excel de livraison â€” communiquÃ©s via le
// bouton "tÃ©lÃ©charger le modÃ¨le" de app-import-fichier. Le rapprochement
// (voir rapprocherLigne) compare le texte normalisÃ© (minuscule, sans
// accents), pas une correspondance exacte sur la casse/l'orthographe.
const COLONNES_MODELE_LIVRAISON = ['produit', 'codeBarre', 'lot', 'peremption', 'quantite', 'prixAchatReel', 'emplacement'];

type StatutLigneImportee = 'rapprochee' | 'ambigue' | 'non_trouvee' | 'ignoree';

interface LigneImportee {
  /** Texte du produit tel qu'Ã©crit dans le fichier â€” pour affichage uniquement. */
  produitTexte: string;
  statut: StatutLigneImportee;
  /** Index dans `this.lignes`, ou `null` si non rapprochÃ©e/ignorÃ©e. */
  ligneIndex: number | null;
  numeroLot: string;
  datePeremption: string | null;
  quantite: number | null;
  prixAchatReel: number | null;
  emplacement: Emplacement;
}

@Component({
  selector: 'app-reception',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TranslateModule,
    AideBoutonComponent,
    RetourBoutonComponent,
    ImportFichierComponent,
    ActionIconComponent,
  ],
  templateUrl: './reception.component.html',
})
export class ReceptionComponent {
  private readonly commandeService = inject(CommandeFournisseurService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly emplacementOptions = EMPLACEMENT_OPTIONS;
  readonly emplacementLabels = EMPLACEMENT_LABELS;
  readonly colonnesModeleLivraison = COLONNES_MODELE_LIVRAISON;

  readonly commande = signal<CommandeFournisseur | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly resultat = signal<ReceptionResultat | null>(null);
  readonly lignesImportees = signal<LigneImportee[]>([]);
  readonly erreurImport = signal(false);

  lignes: LigneReceptionFormulaire[] = [];

  readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
  }

  peremptionRequise(produit: ProduitLigneCommande): boolean {
    return produit.rayon === 'medicament';
  }

  ajouterLot(ligne: LigneReceptionFormulaire): void {
    ligne.lots.push({
      numeroLot: '',
      datePeremption: null,
      prixAchatReel: 0,
      emplacement: 'rayon',
      quantite: ligne.reliquat > 0 ? ligne.reliquat : 1,
      chaineDuFroidRespectee: true,
      etatConforme: true,
      accepterPeremptionCourte: false,
    });
  }

  /** Jours restants avant péremption pour ce lot, ou `null` si aucune date saisie. */
  joursAvantPeremption(lot: LotFormulaire): number | null {
    if (!lot.datePeremption) return null;
    return Math.floor((new Date(lot.datePeremption).getTime() - Date.now()) / 86400000);
  }

  /** Vrai si ce lot sera refusé par le serveur à moins d'être explicitement accepté. */
  peremptionTropCourte(produit: ProduitLigneCommande, lot: LotFormulaire): boolean {
    if (produit.rayon !== 'medicament') return false;
    const jours = this.joursAvantPeremption(lot);
    return jours !== null && jours < SEUIL_REFUS_PEREMPTION_JOURS;
  }

  supprimerLot(ligne: LigneReceptionFormulaire, index: number): void {
    ligne.lots.splice(index, 1);
  }

  private static readonly CLES_MOTIF_REFUS: Record<MotifRefusLigne, string> = {
    chaineDuFroidRompue: 'APPROVISIONNEMENT.RECEPTION.MOTIF_CHAINE_DU_FROID_ROMPUE',
    etatNonConforme: 'APPROVISIONNEMENT.RECEPTION.MOTIF_ETAT_NON_CONFORME',
    peremptionTropCourte: 'APPROVISIONNEMENT.RECEPTION.MOTIF_PEREMPTION_TROP_COURTE',
  };

  motifLabelKey(motif: MotifRefusLigne): string {
    return ReceptionComponent.CLES_MOTIF_REFUS[motif];
  }

  nomProduit(produitId: string): string {
    const ligne = this.commande()?.lignes.find((l) => this.idDe(l) === produitId);
    return ligne ? (ligne.produit as ProduitLigneCommande).nom : produitId;
  }

  private idDe(ligne: LigneCommandeFournisseur): string {
    return typeof ligne.produit === 'string' ? ligne.produit : ligne.produit._id;
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.commandeService.get(this.id).subscribe({
      next: (commande) => {
        if (!['envoyee', 'partiellement_livree'].includes(commande.statut)) {
          this.router.navigate(['/approvisionnement/commandes', this.id]);
          return;
        }

        this.commande.set(commande);
        this.lignes = commande.lignes
          .filter((ligne) => ligne.quantiteRecue < ligne.quantiteCommandee)
          .map((ligne) => ({
            produit: ligne.produit as ProduitLigneCommande,
            reliquat: ligne.quantiteCommandee - ligne.quantiteRecue,
            lots: [],
          }));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('APPROVISIONNEMENT.RECEPTION.ERREUR_RECEPTION');
        this.loading.set(false);
      },
    });
  }

  // ---------- Import Excel : rapprochement et correction ----------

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

  private dateCellule(valeur: string | number | Date | undefined): string | null {
    if (valeur instanceof Date) {
      // Champs calendaires locaux de l'objet Date, jamais toISOString() : un
      // passage par UTC pourrait faire glisser le jour affichÃ© d'un fuseau Ã 
      // l'autre (vÃ©rifiÃ© : une date Excel "30/06/2027" lue par ExcelJS peut
      // ressortir en toISOString() la veille au soir selon le fuseau local).
      const annee = valeur.getFullYear();
      const mois = String(valeur.getMonth() + 1).padStart(2, '0');
      const jour = String(valeur.getDate()).padStart(2, '0');
      return `${annee}-${mois}-${jour}`;
    }
    if (typeof valeur === 'string' && valeur.trim()) {
      const texte = valeur.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(texte)) return texte;
      const correspondance = texte.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
      if (correspondance) {
        const [, jour, mois, annee] = correspondance;
        return `${annee}-${mois.padStart(2, '0')}-${jour.padStart(2, '0')}`;
      }
    }
    return null;
  }

  private emplacementCellule(valeur: string | number | Date | undefined): Emplacement {
    const texte = this.normaliser(this.texteCellule(valeur));
    const trouve = this.emplacementOptions.find(
      (option) => option.value === texte || this.normaliser(option.label) === texte,
    );
    return trouve?.value ?? 'rayon';
  }

  /**
   * Rapproche une ligne de fichier avec une ligne de LA commande en cours â€”
   * jamais tout le catalogue (voir docs/metier-officine.md, dÃ©cision actÃ©e :
   * le scÃ©nario normal est "le fournisseur livre ce qui a Ã©tÃ© commandÃ©").
   * PrioritÃ© : code-barres/code interne exact, puis nom exact, puis
   * correspondance partielle. Plusieurs candidats â†’ ambiguÃ«, jamais un choix
   * arbitraire.
   */
  private rapprocherLigne(brut: LigneFichier): { ligneIndex: number | null; statut: StatutLigneImportee } {
    const codeBrut = this.normaliser(this.texteCellule(brut['codeBarre']));
    if (codeBrut) {
      const index = this.lignes.findIndex(
        (ligne) =>
          this.normaliser(ligne.produit.codeBarre ?? '') === codeBrut ||
          this.normaliser(ligne.produit.codeInterne) === codeBrut,
      );
      if (index !== -1) return { ligneIndex: index, statut: 'rapprochee' };
    }

    const nomBrut = this.normaliser(this.texteCellule(brut['produit']));
    if (!nomBrut) return { ligneIndex: null, statut: 'non_trouvee' };

    const noms = this.lignes.map((ligne) => this.normaliser(ligne.produit.nom));

    const exacts = noms.map((nom, i) => (nom === nomBrut ? i : -1)).filter((i) => i !== -1);
    if (exacts.length === 1) return { ligneIndex: exacts[0], statut: 'rapprochee' };
    if (exacts.length > 1) return { ligneIndex: null, statut: 'ambigue' };

    const partiels = noms
      .map((nom, i) => (nom.includes(nomBrut) || nomBrut.includes(nom) ? i : -1))
      .filter((i) => i !== -1);
    if (partiels.length === 1) return { ligneIndex: partiels[0], statut: 'rapprochee' };
    if (partiels.length > 1) return { ligneIndex: null, statut: 'ambigue' };

    return { ligneIndex: null, statut: 'non_trouvee' };
  }

  surFichierImporte(lignesBrutes: LigneFichier[]): void {
    this.erreurImport.set(false);
    this.lignesImportees.set(
      lignesBrutes.map((brut) => {
        const { ligneIndex, statut } = this.rapprocherLigne(brut);
        return {
          produitTexte: this.texteCellule(brut['produit']),
          statut,
          ligneIndex,
          numeroLot: this.texteCellule(brut['lot']),
          datePeremption: this.dateCellule(brut['peremption']),
          quantite: this.nombreCellule(brut['quantite']),
          prixAchatReel: this.nombreCellule(brut['prixAchatReel']),
          emplacement: this.emplacementCellule(brut['emplacement']),
        };
      }),
    );
  }

  /** AppelÃ©e par le <select> "Associer Ã â€¦" â€” `null` signifie "ignorer cette ligne". */
  associerLigneImportee(ligneImportee: LigneImportee, ligneIndex: number | null): void {
    ligneImportee.ligneIndex = ligneIndex;
    ligneImportee.statut = ligneIndex === null ? 'ignoree' : 'rapprochee';
  }

  /**
   * Pousse chaque ligne importÃ©e (rapprochÃ©e ou corrigÃ©e manuellement) dans
   * le tableau de lots dÃ©jÃ  existant â€” exactement comme `ajouterLot`, juste
   * rempli avec les valeurs du fichier au lieu de valeurs vides. Rien
   * d'autre ne change : le formulaire manuel ci-dessous affiche ces lots,
   * modifiables, avant le clic final sur "Valider la rÃ©ception".
   */
  validerImport(): void {
    const restantes: LigneImportee[] = [];
    for (const ligneImportee of this.lignesImportees()) {
      if (ligneImportee.ligneIndex !== null) {
        const ligne = this.lignes[ligneImportee.ligneIndex];
        ligne.lots.push({
          numeroLot: ligneImportee.numeroLot,
          datePeremption: ligneImportee.datePeremption,
          prixAchatReel: ligneImportee.prixAchatReel ?? 0,
          emplacement: ligneImportee.emplacement,
          quantite: ligneImportee.quantite ?? (ligne.reliquat > 0 ? ligne.reliquat : 1),
          chaineDuFroidRespectee: true,
          etatConforme: true,
          accepterPeremptionCourte: false,
        });
      } else if (ligneImportee.statut !== 'ignoree') {
        // Encore ambiguë/non trouvée : reste affichée pour correction au lieu
        // de disparaître silencieusement (bug trouvé en relisant ce code —
        // vider tout le tableau ici perdait les lignes non résolues sans
        // aucun avertissement).
        restantes.push(ligneImportee);
      }
    }
    this.lignesImportees.set(restantes);
  }

  submit(): void {
    const payload: ReceptionInput = {
      lignes: this.lignes
        .filter((ligne) => ligne.lots.length > 0)
        .map((ligne) => ({
          produit: ligne.produit._id,
          lots: ligne.lots.map((lot) => ({
            quantite: Number(lot.quantite),
            numeroLot: lot.numeroLot,
            datePeremption: lot.datePeremption || null,
            prixAchatReel: Number(lot.prixAchatReel),
            emplacement: lot.emplacement,
            chaineDuFroidRespectee: lot.chaineDuFroidRespectee,
            etatConforme: lot.etatConforme,
            accepterPeremptionCourte: lot.accepterPeremptionCourte,
          })),
        })),
    };

    if (payload.lignes.length === 0) {
      this.error.set('APPROVISIONNEMENT.RECEPTION.ERREUR_AUCUN_LOT');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.commandeService.receptionner(this.id, payload).subscribe({
      next: (resultat) => {
        this.resultat.set(resultat);
        this.saving.set(false);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'APPROVISIONNEMENT.RECEPTION.ERREUR_RECEPTION');
      },
    });
  }
}
