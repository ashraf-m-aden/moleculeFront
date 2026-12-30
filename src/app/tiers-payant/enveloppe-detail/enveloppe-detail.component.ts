import { Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { EnveloppeService } from 'services/tiers-payant/enveloppe.service';
import { TypePaiementService } from 'services/vente-caisse/type-paiement.service';
import { ParametreService } from 'services/parametres/parametre.service';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { JournalService } from 'services/admin/journal.service';
import { EntreeJournal } from 'core/types/Journal';
import { BADGE_ENVELOPPE } from 'core/structure/facture-labels';
import { enLettres } from 'core/structure/en-lettres';
import { CHAMPS_PRISE_EN_CHARGE, Enveloppe, Facture, LIBELLES_CHAMPS } from 'core/types/TiersPayant';
import { TypePaiement } from 'core/types/TypePaiement';
import { Parametre } from 'core/types/Parametre';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';
import { PromptService } from 'shared/prompt/prompt.service';
import { ConfirmService } from 'shared/confirm/confirm.service';

@Component({
  selector: 'app-enveloppe-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './enveloppe-detail.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './enveloppe-detail.component.scss'],
})
export class EnveloppeDetailComponent {
  private readonly service = inject(EnveloppeService);
  private readonly authService = inject(AuthService);
  private readonly promptService = inject(PromptService);
  private readonly confirmService = inject(ConfirmService);
  readonly translate = inject(TranslateService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  private readonly dialog = inject(MatDialog);
  private readonly ajout = viewChild.required<TemplateRef<unknown>>('ajout');
  private readonly paiement = viewChild.required<TemplateRef<unknown>>('paiement');
  private dialogue?: MatDialogRef<unknown>;

  private readonly journal = inject(JournalService);
  readonly historique = signal<EntreeJournal[]>([]);
  readonly badges = BADGE_ENVELOPPE;
  readonly libelles = LIBELLES_CHAMPS;
  readonly enveloppe = signal<Enveloppe | null>(null);
  readonly typesPaiement = signal<TypePaiement[]>([]);
  readonly parametre = signal<Parametre | null>(null);
  readonly error = signal<string | null>(null);
  readonly working = signal(false);
  readonly apercu = signal(false);
  /** Factures de l'organisme sans enveloppe ; `null` : panneau d'ajout fermé. */
  readonly disponibles = signal<Facture[] | null>(null);
  readonly choix = signal<ReadonlySet<string>>(new Set());

  /** Seules les références renseignées sur au moins une ligne ont une colonne. */
  readonly colonnes = computed(() =>
    CHAMPS_PRISE_EN_CHARGE.filter((champ) => this.enveloppe()?.lignes.some((l) => l[champ])),
  );
  readonly lignes = computed(() =>
    [...(this.enveloppe()?.lignes ?? [])].sort((a, b) => a.numeroVente - b.numeroVente),
  );
  readonly totalVentes = computed(() => this.lignes().reduce((s, l) => s + l.totalVente, 0));

  reglement = { montant: null as number | null, typePaiement: '', reference: '' };

  constructor() {
    this.service.get(this.id).subscribe({
      next: (e) => this.enveloppe.set(e),
      error: () => this.error.set('TIERS_PAYANT.ERREUR_CHARGEMENT'),
    });
    inject(TypePaiementService).list().subscribe((types) => this.typesPaiement.set(types));
    inject(ParametreService).get().subscribe({ next: (p) => this.parametre.set(p), error: () => {} });
  }

  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.CLIENTS, 'ecriture');
  }

  modifiable(e: Enveloppe): boolean {
    return this.peutEcrire() && e.statut !== 'reglee' && e.statut !== 'annulee';
  }

  reference(e: Enveloppe): string {
    return `FAC-${new Date(e.createdAt).getFullYear()}-${String(e.numero).padStart(4, '0')}`;
  }

  montantEnLettres(montant: number): string | null {
    return (this.translate.currentLang || this.translate.defaultLang) === 'en' ? null : enLettres(montant);
  }

  imprimer(): void {
    window.print();
  }

  renommer(e: Enveloppe): void {
    this.promptService
      .demander({ message: this.translate.instant('TIERS_PAYANT.ENVELOPPES.NOM'), valeurInitiale: e.nom })
      .subscribe((nom) => {
        if (nom) this.appliquer(this.service.renommer(this.id, nom));
      });
  }

  ouvrirAjout(e: Enveloppe): void {
    this.choix.set(new Set());
    this.disponibles.set(null);
    this.error.set(null);
    this.dialogue = this.dialog.open(this.ajout(), { width: '760px', maxWidth: '96vw' });
    this.service.factures(e.organisme._id).subscribe({
      next: (factures) => this.disponibles.set(factures.filter((f) => !f.enveloppe)),
      error: () => this.error.set('TIERS_PAYANT.ERREUR_CHARGEMENT'),
    });
  }

  ouvrirReglement(e: Enveloppe): void {
    this.reglement = { montant: e.reste, typePaiement: '', reference: '' };
    this.error.set(null);
    this.dialogue = this.dialog.open(this.paiement(), { width: '520px', maxWidth: '96vw' });
  }

  fermer(): void {
    this.dialogue?.close();
  }

  part(e: Enveloppe): number {
    return e.total ? Math.round((e.montantRegle / e.total) * 100) : 0;
  }

  basculer(vente: string): void {
    const choix = new Set(this.choix());
    if (!choix.delete(vente)) choix.add(vente);
    this.choix.set(choix);
  }

  toutBasculer(): void {
    const toutes = this.disponibles() ?? [];
    this.choix.set(new Set(this.choix().size === toutes.length ? [] : toutes.map((f) => f.vente)));
  }

  ajouter(): void {
    this.appliquer(this.service.ajouter(this.id, [...this.choix()]), () => this.fermer());
  }

  retirer(vente: string, numero: number): void {
    this.confirmService
      .demander({ message: this.translate.instant('TIERS_PAYANT.ENVELOPPES.CONFIRM_RETRAIT', { numero }), danger: true })
      .subscribe((oui) => {
        if (oui) this.appliquer(this.service.retirer(this.id, vente));
      });
  }

  refuser(vente: string, numero: number): void {
    this.promptService
      .demander({ message: this.translate.instant('TIERS_PAYANT.ENVELOPPES.MOTIF_REFUS', { numero }) })
      .subscribe((motif) => {
        if (motif) this.appliquer(this.service.refuser(this.id, vente, motif));
      });
  }

  regler(): void {
    const { montant, typePaiement, reference } = this.reglement;
    if (!montant || !typePaiement) return;
    this.appliquer(
      this.service.regler(this.id, { montant, typePaiement, reference: reference || undefined }),
      () => this.fermer(),
    );
  }

  annuler(): void {
    this.promptService
      .demander({ message: this.translate.instant('TIERS_PAYANT.ENVELOPPES.MOTIF_ANNULATION') })
      .subscribe((motif) => {
        if (motif) this.appliquer(this.service.annuler(this.id, motif));
      });
  }

  private appliquer(appel: Observable<Enveloppe>, ensuite?: () => void): void {
    this.working.set(true);
    this.error.set(null);
    appel.subscribe({
      next: (enveloppe) => {
        this.enveloppe.set(enveloppe);
        this.chargerHistorique();
        this.working.set(false);
        ensuite?.();
      },
      error: (err) => {
        this.error.set(err?.error?.error ?? 'TIERS_PAYANT.ERREUR_ENREGISTREMENT');
        this.working.set(false);
      },
    });
  }

  private chargerHistorique(): void {
    this.journal.enveloppe(this.id).subscribe((entrees) => this.historique.set(entrees));
  }
}
