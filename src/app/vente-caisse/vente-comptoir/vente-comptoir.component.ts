import { Component, ElementRef, HostListener, ViewChild, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProduitService } from 'services/referentiel/produit.service';
import { TypePaiementService } from 'services/vente-caisse/type-paiement.service';
import { VenteService } from 'services/vente-caisse/vente.service';
import { SessionCaisseService } from 'services/vente-caisse/session-caisse.service';
import { VenteAttenteService, LigneCaisse, TicketEnAttente } from 'services/vente-caisse/vente-attente.service';
import { AuthService } from 'services/core/auth.service';
import { DelivranceComptoirService } from 'services/ordonnances/delivrance-comptoir.service';
import { FeedbackService } from 'services/core/feedback.service';
import { ConfirmService } from 'shared/confirm/confirm.service';
import { Produit } from 'core/types/Produit';
import { RAYON_LABELS } from 'core/structure/produit-labels';
import { TypePaiement, CODE_ESPECES } from 'core/types/TypePaiement';
import { Vente, VenteInput } from 'core/types/Vente';
import { SessionCaisse } from 'core/types/SessionCaisse';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_DISPENSATION } from 'core/structure/vente-caisse-roles';
import { MOTIFS_LEVEE_ORDONNANCE } from 'core/structure/vente-caisse-motifs';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { PriseEnChargeComponent } from './prise-en-charge/prise-en-charge.component';
import { PriseEnCharge, aPayer, corpsPriseEnCharge, priseEnChargeValide, priseEnChargeVide } from './prise-en-charge/prise-en-charge';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

interface LignePaiementCaisse {
  typePaiement: string;
  montant: number | null;
  montantRecu: number | null;
}

// L'écran principal du module (§8.2 : "le cœur du produit"), piste "scan
// d'abord" de docs/maquettes-vente.md — champ de scan qui garde le focus,
// ticket au centre, panneau d'encaissement sur F12. Le FEFO et les contrôles
// réglementaires (stupéfiant, ordonnance) restent entièrement décidés côté
// serveur — cet écran ne fait que collecter produit + quantité, jamais de
// lot : voir molecule-plus-back/app/routes/vente.js. Différences assumées
// avec la maquette d'origine : pas de F2 (client)/F4 (remise), aucun modèle
// ne les porte encore ; pas de réservation de stock pour une vente mise de
// côté (question ouverte §17 entrée 20, non tranchée) ; pas de double
// identification pharmacien pour lever un blocage ordonnance — le rôle de
// l'opérateur connecté suffit, déjà vérifié serveur (ROLES_DISPENSATION).
@Component({
  selector: 'app-vente-comptoir',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, PriseEnChargeComponent, AideBoutonComponent, ActionIconComponent],
  templateUrl: './vente-comptoir.component.html',
  styleUrl: './vente-comptoir.component.scss',
})
export class VenteComptoirComponent {
  private readonly produitService = inject(ProduitService);
  private readonly typePaiementService = inject(TypePaiementService);
  private readonly venteService = inject(VenteService);
  private readonly sessionCaisseService = inject(SessionCaisseService);
  private readonly auth = inject(AuthService);
  private readonly feedback = inject(FeedbackService);
  private readonly translate = inject(TranslateService);
  private readonly confirmService = inject(ConfirmService);
  readonly attente = inject(VenteAttenteService);
  private readonly router = inject(Router);
  private readonly delivrance = inject(DelivranceComptoirService);

  @ViewChild('champScan') champScan?: ElementRef<HTMLInputElement>;

  readonly RAYON_LABELS = RAYON_LABELS;
  readonly MOTIFS_LEVEE_ORDONNANCE = MOTIFS_LEVEE_ORDONNANCE;

  readonly session = signal<SessionCaisse | null>(null);
  readonly dernierTicket = signal<Vente | null>(null);
  readonly resultatsRecherche = signal<Produit[]>([]);
  readonly typesPaiement = signal<TypePaiement[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly panneauPaiement = signal(false);
  readonly panneauAttente = signal(false);
  readonly ligneOrdonnanceCiblee = signal<number | null>(null);
  private confirmationAbandonOuverte = false;
  motifChoisi = '';
  precisionMotif = '';

  readonly peutDispenser = computed(() => hasAnyRole(this.auth.user()?.roles ?? [], ...ROLES_DISPENSATION));

  recherche = '';
  lignes: LigneCaisse[] = [];
  paiements: LignePaiementCaisse[] = [];

  constructor() {
    this.typePaiementService.list().subscribe((types) => this.typesPaiement.set(types));
    this.sessionCaisseService.courante().subscribe({
      next: (session) => {
        this.session.set(session);
        this.attente.charger(session._id);
        // Après la session : sans caisse ouverte, les lignes attendent son ouverture.
        this.lignes.push(...this.delivrance.prendre());
        this.venteService.listPagine({ sessionCaisse: session._id, limite: 1 }).subscribe((page) => {
          this.dernierTicket.set(page.items[0] ?? null);
        });
      },
      // Pas de session ouverte : cet écran n'a pas de sens tout seul, on renvoie
      // vers l'ouverture plutôt que de laisser un comptoir sans caisse derrière.
      error: () => this.router.navigate(['/vente-caisse']),
    });
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'F8':
        event.preventDefault();
        this.basculerAttente();
        break;
      case 'F9':
        event.preventDefault();
        this.ouvrirPremiereLigneOrdonnance();
        break;
      case 'F12':
        event.preventDefault();
        this.ouvrirPaiement();
        break;
      case 'Escape':
        event.preventDefault();
        this.echap();
        break;
    }
  }

  focusScan(): void {
    this.champScan?.nativeElement.focus();
  }

  nomOperateur(cible: { utilisateur: string | { name: string } } | null | undefined): string {
    const valeur = cible?.utilisateur;
    return valeur && typeof valeur === 'object' ? valeur.name : '';
  }

  rechercher(): void {
    if (!this.recherche.trim()) {
      this.resultatsRecherche.set([]);
      return;
    }
    // enabled:true — un produit désactivé (discontinué) ne doit jamais pouvoir être vendu au comptoir,
    // même s'il lui reste du stock sur un lot actif.
    this.produitService.list({ q: this.recherche, enabled: true }).subscribe((produits) => this.resultatsRecherche.set(produits.slice(0, 8)));
  }

  /** Entrée dans le champ de scan : ajoute directement le candidat non ambigu, sinon laisse la liste pour un choix manuel. */
  onScanEntree(): void {
    const q = this.recherche.trim();
    if (!q) return;
    this.produitService.list({ q, enabled: true }).subscribe((produits) => {
      const exact = produits.find((p) => p.codeBarre === q || p.codeInterne.toLowerCase() === q.toLowerCase());
      if (exact) {
        this.ajouterProduit(exact);
      } else if (produits.length === 1) {
        this.ajouterProduit(produits[0]);
      } else {
        this.resultatsRecherche.set(produits.slice(0, 8));
      }
    });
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
    this.focusScan();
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

  /** Ordonnance obligatoire, ni saisie ni motif — ligne comptée dans le total mais qui bloque F12. */
  ligneBloquee(ligne: LigneCaisse): boolean {
    return ligne.produit.ordonnanceObligatoire && !ligne.ordonnance && !ligne.motifOrdonnance.trim();
  }

  /** Plus que ce que l'ordonnance laisse à délivrer. */
  depasseOrdonnance(ligne: LigneCaisse): boolean {
    return !!ligne.ordonnance && ligne.quantite > ligne.ordonnance.reste;
  }

  priseEnCharge: PriseEnCharge = priseEnChargeVide();

  /** Ce que le client paie : le total moins l'organisme, rien pour une remise gratuite. */
  aPayer(): number {
    return aPayer(this.total(), this.priseEnCharge);
  }

  peutOffrir(): boolean {
    return hasAnyRole(this.auth.user()?.roles ?? [], ...ROLES_DISPENSATION);
  }

  /** L'ordonnance que ce ticket délivre, le cas échéant. */
  ordonnanceDuTicket(): LigneCaisse['ordonnance'] {
    return this.lignes.find((l) => l.ordonnance)?.ordonnance;
  }

  /** Rôle de l'opérateur connecté non habilité à la dispensation — aucun motif ne débloque cette ligne, il faut un autre opérateur. */
  ligneNonHabilitee(ligne: LigneCaisse): boolean {
    return ligne.produit.ordonnanceObligatoire && !this.peutDispenser();
  }

  premiereLigneBloqueeIndex(): number {
    return this.lignes.findIndex((l) => this.ligneBloquee(l) && !this.ligneNonHabilitee(l));
  }

  ouvrirPremiereLigneOrdonnance(): void {
    if (this.confirmationAbandonOuverte || this.panneauPaiement() || this.panneauAttente()) return;
    const index = this.premiereLigneBloqueeIndex();
    if (index === -1) return;
    this.ouvrirLigneOrdonnance(index);
  }

  ouvrirLigneOrdonnance(index: number): void {
    this.ligneOrdonnanceCiblee.set(index);
    this.motifChoisi = '';
    this.precisionMotif = '';
  }

  confirmerMotifOrdonnance(): void {
    const index = this.ligneOrdonnanceCiblee();
    if (index == null || !this.motifChoisi) return;
    const motif = MOTIFS_LEVEE_ORDONNANCE.find((m) => m.value === this.motifChoisi);
    const libelle = motif?.label ?? this.motifChoisi;
    this.lignes[index].motifOrdonnance = this.precisionMotif.trim() ? `${libelle} — ${this.precisionMotif.trim()}` : libelle;
    this.ligneOrdonnanceCiblee.set(null);
    this.focusScan();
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

  /**
   * Montant réellement crédité sur le total pour une ligne. Pour un moyen non-espèces, c'est le
   * montant saisi tel quel (aucune notion de "reçu" n'a de sens pour une carte). Pour les espèces,
   * aucun champ "montant" n'est saisi par l'opérateur — seul "montant reçu" l'est — donc ce montant
   * est calculé : le reçu plafonné à ce qu'il reste à couvrir une fois les lignes précédentes du
   * tableau décomptées (ordre d'ajout = ordre d'encaissement réel), l'éventuel surplus devenant de
   * la monnaie à rendre plutôt qu'un montant à saisir séparément.
   */
  montantApplique(index: number): number {
    const ligne = this.paiements[index];
    if (!this.estEspeces(ligne.typePaiement)) return ligne.montant ?? 0;
    const dejaCouvert = this.paiements.slice(0, index).reduce((s, _p, i) => s + this.montantApplique(i), 0);
    const resteAvant = Math.max(this.aPayer() - dejaCouvert, 0);
    return Math.min(ligne.montantRecu ?? 0, resteAvant);
  }

  /** Monnaie à rendre pour une ligne espèces précise — jamais négatif, le montant appliqué est déjà plafonné au reçu. */
  renduLigne(index: number): number {
    const ligne = this.paiements[index];
    if (!this.estEspeces(ligne.typePaiement) || ligne.montantRecu == null) return 0;
    return Math.max(ligne.montantRecu - this.montantApplique(index), 0);
  }

  totalPaiements(): number {
    return Math.round(this.paiements.reduce((somme, _p, index) => somme + this.montantApplique(index), 0));
  }

  resteAPayer(): number {
    return this.aPayer() - this.totalPaiements();
  }

  /** Monnaie à rendre, tous moyens espèces confondus — affichée en bas une fois le dû couvert. */
  renduTotal(): number {
    return this.paiements.reduce((somme, _p, index) => somme + this.renduLigne(index), 0);
  }

  /**
   * Remplit automatiquement le montant restant à payer dans la dernière ligne ajoutée — simple
   * confort de saisie, pas une validation. Ne s'applique qu'à la dernière ligne elle-même (`index`
   * vérifié) : sinon, focuser n'importe quelle ligne pour la corriger réécrirait silencieusement le
   * montant d'une AUTRE ligne (la dernière) que le caissier n'a pas touchée. Sans objet pour les
   * espèces, qui n'ont pas de champ "montant" éditable (voir `montantApplique`).
   */
  completerDernierMontant(index: number): void {
    if (this.paiements.length === 0 || index !== this.paiements.length - 1) return;
    const derniere = this.paiements[this.paiements.length - 1];
    const resteAvant = this.paiements.slice(0, -1).reduce((s, _p, i) => s + this.montantApplique(i), 0);
    derniere.montant = Math.max(this.aPayer() - resteAvant, 0);
  }

  lignesValides(): boolean {
    return (
      this.lignes.length > 0 &&
      this.lignes.every((l) => Number.isInteger(l.quantite) && l.quantite > 0 && !this.depasseOrdonnance(l) && !this.ligneBloquee(l) && !this.ligneNonHabilitee(l))
    );
  }

  /**
   * Ouvre le panneau d'encaissement avec une première ligne vide — jamais de moyen de paiement
   * présélectionné (espèces ou autre) : l'opérateur choisit toujours lui-même, même pour un
   * paiement simple à un seul moyen.
   */
  ouvrirPaiement(): void {
    if (this.confirmationAbandonOuverte || this.ligneOrdonnanceCiblee() != null || this.panneauAttente()) return;
    if (!this.lignesValides() || this.saving()) return;
    if (this.paiements.length === 0) {
      this.paiements.push({ typePaiement: '', montant: null, montantRecu: null });
    }
    // Le ticket a pu changer depuis le choix de l'organisme.
    const organisme = this.priseEnCharge.organisme;
    if (organisme) this.priseEnCharge.montant = Math.round((this.total() * organisme.tauxPriseEnCharge) / 100);
    this.panneauPaiement.set(true);
  }

  peutValider(): boolean {
    return (
      this.lignesValides() &&
      priseEnChargeValide(this.total(), this.priseEnCharge) &&
      this.paiementsValides() &&
      !this.saving()
    );
  }

  /** Rien à saisir quand l'organisme ou la gratuité couvre tout. */
  private paiementsValides(): boolean {
    if (this.aPayer() === 0) return true;
    return (
      this.paiements.length > 0 &&
      this.paiements.every((p) => p.typePaiement && (this.estEspeces(p.typePaiement) ? p.montantRecu != null && p.montantRecu >= 0 : p.montant != null && p.montant >= 0)) &&
      this.totalPaiements() === this.aPayer()
    );
  }

  valider(): void {
    const ordonnance = this.ordonnanceDuTicket();
    const payload: VenteInput = {
      ...(ordonnance ? { ordonnance: ordonnance.id } : {}),
      lignes: this.lignes.map((l) => ({
        produit: l.produit._id,
        quantite: l.quantite,
        ...(l.ordonnance
          ? { ligneOrdonnance: l.ordonnance.ligneId, substitutionMotif: l.ordonnance.substitutionMotif }
          : l.produit.ordonnanceObligatoire
            ? { motifOrdonnance: l.motifOrdonnance }
            : {}),
      })),
      paiements:
        this.aPayer() === 0
          ? []
          : this.paiements.map((p, index) => ({
              typePaiement: p.typePaiement,
              montant: Number(this.montantApplique(index)),
              ...(p.montantRecu != null ? { montantRecu: Number(p.montantRecu) } : {}),
            })),
      ...corpsPriseEnCharge(this.priseEnCharge),
    };

    this.saving.set(true);
    this.error.set(null);

    this.venteService.creer(payload).subscribe({
      next: (vente) => this.router.navigate(['/vente-caisse/ventes', vente._id]),
      error: (err) => {
        this.saving.set(false);
        this.panneauPaiement.set(false);
        this.error.set(err?.error?.error ?? 'VENTE_CAISSE.COMPTOIR.ERREUR_VENTE');
      },
    });
  }

  /** F8 : met le panier en cours de côté s'il y en a un, sinon ouvre la liste des paniers déjà en attente. */
  basculerAttente(): void {
    if (this.confirmationAbandonOuverte || this.panneauPaiement() || this.ligneOrdonnanceCiblee() != null) return;
    if (this.lignes.length > 0) {
      this.mettreEnAttente();
    } else if (this.attente.tickets().length > 0) {
      this.panneauAttente.set(true);
    }
  }

  private mettreEnAttente(): void {
    this.attente.ajouter({ lignes: this.lignes, total: this.total(), utilisateur: this.auth.user()?.name ?? '' });
    this.lignes = [];
    this.paiements = [];
    this.priseEnCharge = priseEnChargeVide();
    this.feedback.succes('VENTE_CAISSE.COMPTOIR.ATTENTE.SUCCES_MISE_DE_COTE');
    this.focusScan();
  }

  reprendre(ticket: TicketEnAttente): void {
    if (this.lignes.length > 0) return;
    const repris = this.attente.retirer(ticket.id);
    if (!repris) return;
    this.lignes = repris.lignes;
    this.panneauAttente.set(false);
    this.focusScan();
  }

  abandonnerAttente(ticket: TicketEnAttente): void {
    this.attente.retirer(ticket.id);
  }

  heureAttente(ticket: TicketEnAttente): string {
    return new Date(ticket.dateMiseDeCote).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  /** Échap : ferme un panneau ouvert, sinon vide le ticket en cours (avec confirmation, c'est destructif). */
  echap(): void {
    if (this.confirmationAbandonOuverte) return;
    if (this.ligneOrdonnanceCiblee() != null) {
      this.ligneOrdonnanceCiblee.set(null);
      return;
    }
    if (this.panneauPaiement()) {
      this.panneauPaiement.set(false);
      return;
    }
    if (this.panneauAttente()) {
      this.panneauAttente.set(false);
      return;
    }
    if (this.lignes.length === 0) return;

    this.confirmationAbandonOuverte = true;
    this.confirmService
      .demander({ message: this.translate.instant('VENTE_CAISSE.COMPTOIR.CONFIRM_ABANDON'), danger: true })
      .subscribe((ok) => {
        this.confirmationAbandonOuverte = false;
        if (ok) {
          this.lignes = [];
          this.paiements = [];
          this.priseEnCharge = priseEnChargeVide();
          this.focusScan();
        }
      });
  }
}
