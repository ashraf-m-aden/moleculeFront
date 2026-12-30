import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { OrdonnanceService } from 'services/ordonnances/ordonnance.service';
import { ProduitService } from 'services/referentiel/produit.service';
import { DelivranceComptoirService } from 'services/ordonnances/delivrance-comptoir.service';
import { LigneCaisse } from 'services/vente-caisse/vente-attente.service';
import { STATUT_ORDONNANCE_LABELS, STATUT_ORDONNANCE_BADGE } from 'core/structure/ordonnance-labels';
import { Ordonnance, LigneOrdonnance, DelivranceOrdonnance, ProduitOrdonnance } from 'core/types/Ordonnance';
import { Produit } from 'core/types/Produit';
import { ConfirmService } from 'shared/confirm/confirm.service';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

interface SaisieDelivrance {
  quantite: number | null;
  produitDelivre: string;
  substitutionMotif: string;
}

// Écran de délivrance (§9.2) : chaque ligne affiche prescrit/délivré/reste
// pour le cycle courant, avec une saisie inline (quantité + produit délivré
// + motif si substitution). La délivrance se fait en vendant : les lignes
// saisies partent au comptoir. "Renouveler"
// n'apparaît que si l'ordonnance est soldée sur son cycle courant ET qu'il
// reste des renouvellements autorisés — garde-fou côté écran, le serveur
// vérifiant lui-même l'épuisement et la précocité (voir
// molecule-plus-back/app/routes/ordonnance.js) : la double vérification
// reste nécessaire, l'écran n'étant que de l'UX, pas la sécurité.
@Component({
  selector: 'app-ordonnance-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './ordonnance-detail.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './ordonnance-detail.component.scss'],
})
export class OrdonnanceDetailComponent {
  private readonly ordonnanceService = inject(OrdonnanceService);
  private readonly produitService = inject(ProduitService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly delivranceComptoir = inject(DelivranceComptoirService);

  private readonly confirmService = inject(ConfirmService);
  private readonly translate = inject(TranslateService);

  readonly statutLabels = STATUT_ORDONNANCE_LABELS;
  readonly statutBadge = STATUT_ORDONNANCE_BADGE;

  readonly produits = signal<Produit[]>([]);
  readonly ordonnance = signal<Ordonnance | null>(null);
  readonly loading = signal(false);
  readonly working = signal(false);
  readonly error = signal<string | null>(null);
  readonly erreurRenouvellement = signal<string | null>(null);

  saisies: Record<string, SaisieDelivrance> = {};

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.produitService.list().subscribe((produits) => this.produits.set(produits));
    this.charger();
  }

  /** Produits du même groupe générique que la ligne (hors le produit prescrit lui-même) — proposés comme substitution de bonne foi, jamais imposés. */
  candidatsSubstitution(ligne: LigneOrdonnance): Produit[] {
    const produit = this.produits().find((p) => p._id === this.idProduit(ligne.produitPrescrit));
    if (!produit?.groupeGenerique) return [];
    return this.produits().filter((p) => p._id !== produit._id && p.groupeGenerique === produit.groupeGenerique);
  }

  nomProduit(produit: string | ProduitOrdonnance): string {
    return typeof produit === 'string' ? produit : `${produit.nom} (${produit.codeInterne})`;
  }

  nomUtilisateur(valeur: string | { name: string }): string {
    return typeof valeur === 'string' ? valeur : valeur.name;
  }

  idProduit(produit: string | ProduitOrdonnance): string {
    return typeof produit === 'string' ? produit : produit._id;
  }

  estSubstitution(delivrance: DelivranceOrdonnance, ligne: LigneOrdonnance): boolean {
    return this.idProduit(delivrance.produitDelivre) !== this.idProduit(ligne.produitPrescrit);
  }

  peutRenouveler(ordonnance: Ordonnance): boolean {
    return ordonnance.statut === 'soldee' && ordonnance.renouvellementsEffectues < ordonnance.renouvellementsAutorises;
  }

  peutDelivrer(ordonnance: Ordonnance): boolean {
    return ordonnance.lignes.some((l) => l.resteADelivrer > 0);
  }

  total(o: Ordonnance): { prescrit: number; delivre: number; reste: number } {
    const prescrit = o.lignes.reduce((s, l) => s + l.quantitePrescrite, 0);
    const reste = o.lignes.reduce((s, l) => s + l.resteADelivrer, 0);
    return { prescrit, reste, delivre: prescrit - reste };
  }

  demanderRenouvellement(): void {
    this.confirmService
      .demander({ message: this.translate.instant('ORDONNANCES.DETAIL.CONFIRM_RENOUVELLEMENT') })
      .subscribe((oui) => {
        if (oui) this.renouveler();
      });
  }

  delivrerAuComptoir(ordonnance: Ordonnance): void {
    this.error.set(null);
    const lignes: LigneCaisse[] = [];

    for (const ligne of ordonnance.lignes) {
      const saisie = this.saisies[ligne._id];
      if (ligne.resteADelivrer === 0 || !saisie?.quantite) continue;

      const prescrit = this.idProduit(ligne.produitPrescrit);
      const delivre = saisie.produitDelivre || prescrit;
      const substitution = delivre !== prescrit;
      if (!Number.isInteger(saisie.quantite) || saisie.quantite < 0 || saisie.quantite > ligne.resteADelivrer) {
        return this.error.set('ORDONNANCES.DETAIL.ERREUR_QUANTITE');
      }
      if (substitution && !saisie.substitutionMotif.trim()) {
        return this.error.set('ORDONNANCES.DETAIL.ERREUR_MOTIF');
      }
      const produit = this.produits().find((p) => p._id === delivre);
      if (!produit || produit.enabled === false) {
        return this.error.set('ORDONNANCES.DETAIL.ERREUR_PRODUIT');
      }
      if (lignes.some((l) => l.produit._id === produit._id)) {
        return this.error.set('ORDONNANCES.DETAIL.ERREUR_DOUBLON');
      }

      lignes.push({
        produit,
        quantite: saisie.quantite,
        motifOrdonnance: '',
        ordonnance: {
          id: ordonnance._id,
          ligneId: ligne._id,
          patient: ordonnance.patientNom,
          reste: ligne.resteADelivrer,
          ...(substitution ? { substitutionMotif: saisie.substitutionMotif.trim() } : {}),
        },
      });
    }

    if (lignes.length === 0) return this.error.set('ORDONNANCES.DETAIL.ERREUR_QUANTITE');
    this.delivranceComptoir.preparer(lignes);
    this.router.navigate(['/vente-caisse/comptoir']);
  }

  renouveler(): void {
    this.working.set(true);
    this.erreurRenouvellement.set(null);

    this.ordonnanceService.renouveler(this.id).subscribe({
      next: (ordonnance) => {
        this.ordonnance.set(ordonnance);
        this.initialiserSaisies(ordonnance);
        this.working.set(false);
      },
      error: (err) => {
        this.working.set(false);
        this.erreurRenouvellement.set(err?.error?.error ?? 'ORDONNANCES.DETAIL.ERREUR_RENOUVELLEMENT');
      },
    });
  }

  private initialiserSaisies(ordonnance: Ordonnance): void {
    this.saisies = {};
    for (const ligne of ordonnance.lignes) {
      this.saisies[ligne._id] = {
        quantite: null,
        produitDelivre: this.idProduit(ligne.produitPrescrit),
        substitutionMotif: '',
      };
    }
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.ordonnanceService.get(this.id).subscribe({
      next: (ordonnance) => {
        this.ordonnance.set(ordonnance);
        this.initialiserSaisies(ordonnance);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('ORDONNANCES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
