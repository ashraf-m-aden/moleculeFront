import { Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { EnveloppeService } from 'services/tiers-payant/enveloppe.service';
import { OrganismeService } from 'services/tiers-payant/organisme.service';
import { AuthService } from 'services/core/auth.service';
import { FeedbackService } from 'services/core/feedback.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { Enveloppe, Facture, Organisme } from 'core/types/TiersPayant';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

export type EtatFacture = 'toutes' | 'attente' | 'refusees' | 'recouvrees';

/** `AAAA-MM-JJ` à l'heure locale. */
function jour(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-facture-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './facture-list.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './facture-list.component.scss'],
})
export class FactureListComponent {
  private readonly service = inject(EnveloppeService);
  private readonly authService = inject(AuthService);
  private readonly feedback = inject(FeedbackService);
  private readonly router = inject(Router);

  private readonly dialog = inject(MatDialog);
  private readonly rangement = viewChild.required<TemplateRef<unknown>>('rangement');
  private dialogue?: MatDialogRef<unknown>;

  readonly etats: EtatFacture[] = ['toutes', 'attente', 'refusees', 'recouvrees'];
  readonly organismes = signal<Organisme[]>([]);
  /** `null` : rien n'a encore été récupéré. */
  readonly factures = signal<Facture[] | null>(null);
  readonly etat = signal<EtatFacture>('toutes');
  readonly choix = signal<ReadonlySet<string>>(new Set());
  /** Enveloppes encore ouvertes de l'organisme récupéré. */
  readonly enveloppes = signal<Enveloppe[]>([]);
  readonly error = signal<string | null>(null);
  readonly working = signal(false);

  readonly affichees = computed(() => this.filtrer(this.etat()));
  readonly disponibles = computed(() => this.affichees().filter((f) => !f.enveloppe));
  readonly totalChoisi = computed(() =>
    (this.factures() ?? []).filter((f) => this.choix().has(f.vente)).reduce((s, f) => s + f.montant, 0),
  );

  recherche = {
    organisme: inject(ActivatedRoute).snapshot.queryParamMap.get('organisme') ?? '',
    dateDebut: jour(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
    dateFin: jour(new Date()),
  };
  /** Organisme des factures affichées, qui peut différer du champ resaisi. */
  organismeAffiche = '';
  /** Enveloppe de destination ; vide = en créer une. */
  cible = '';
  nom = '';

  constructor() {
    inject(OrganismeService).list().subscribe((liste) => this.organismes.set(liste));
    if (this.recherche.organisme) this.recuperer();
  }

  nomOrganisme(): string {
    return this.organismes().find((o) => o._id === this.organismeAffiche)?.nom ?? '';
  }

  /** `0` : ce mois-ci ; `-1` : le mois dernier. */
  periode(decalage: number): void {
    const maintenant = new Date();
    const debut = new Date(maintenant.getFullYear(), maintenant.getMonth() + decalage, 1);
    const fin = decalage === 0 ? maintenant : new Date(maintenant.getFullYear(), maintenant.getMonth() + decalage + 1, 0);
    this.recherche.dateDebut = jour(debut);
    this.recherche.dateFin = jour(fin);
    this.recuperer();
  }

  ranger(): void {
    const mois = new Date(this.recherche.dateDebut || Date.now()).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    this.cible = '';
    this.nom = `${this.nomOrganisme()} — ${mois}`;
    this.error.set(null);
    this.dialogue = this.dialog.open(this.rangement(), { width: '520px', maxWidth: '96vw' });
  }

  fermer(): void {
    this.dialogue?.close();
  }

  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.CLIENTS, 'ecriture');
  }

  filtrer(etat: EtatFacture): Facture[] {
    const toutes = this.factures() ?? [];
    return etat === 'toutes' ? toutes : toutes.filter((f) => this.etatDe(f) === etat);
  }

  etatDe(f: Facture): Exclude<EtatFacture, 'toutes'> {
    return f.recouvree ? 'recouvrees' : f.refus ? 'refusees' : 'attente';
  }

  somme(factures: Facture[]): number {
    return factures.reduce((s, f) => s + f.montant, 0);
  }

  recuperer(): void {
    const { organisme, dateDebut, dateFin } = this.recherche;
    if (!organisme) return;
    this.error.set(null);
    this.service.factures(organisme, dateDebut, dateFin).subscribe({
      next: (factures) => {
        this.organismeAffiche = organisme;
        this.factures.set(factures);
        this.choix.set(new Set());
        this.chargerEnveloppes();
      },
      error: (err) => this.error.set(err?.error?.error ?? 'TIERS_PAYANT.ERREUR_CHARGEMENT'),
    });
  }

  private chargerEnveloppes(): void {
    this.service.listPagine({ organisme: this.organismeAffiche, page: 1, limite: 100 }).subscribe(({ items }) =>
      this.enveloppes.set(items.filter((e) => e.statut === 'emise' || e.statut === 'partiellement_reglee')),
    );
  }

  changerEtat(etat: EtatFacture): void {
    this.etat.set(etat);
    this.choix.set(new Set());
  }

  basculer(vente: string): void {
    const choix = new Set(this.choix());
    if (!choix.delete(vente)) choix.add(vente);
    this.choix.set(choix);
  }

  toutBasculer(): void {
    const disponibles = this.disponibles();
    const complet = disponibles.every((f) => this.choix().has(f.vente));
    this.choix.set(new Set(complet ? [] : disponibles.map((f) => f.vente)));
  }

  mettreEnEnveloppe(): void {
    const ventes = [...this.choix()];
    if (!ventes.length || (!this.cible && !this.nom.trim())) return;
    this.error.set(null);
    this.working.set(true);
    const appel = this.cible
      ? this.service.ajouter(this.cible, ventes)
      : this.service.creer({ nom: this.nom.trim(), organisme: this.organismeAffiche, ventes });
    appel.subscribe({
      next: (enveloppe) => {
        this.working.set(false);
        this.fermer();
        this.feedback.succes('TIERS_PAYANT.ENVELOPPES.ENREGISTREE');
        this.router.navigate(['/tiers-payant/enveloppes', enveloppe._id]);
      },
      error: (err) => {
        this.working.set(false);
        this.error.set(err?.error?.error ?? 'TIERS_PAYANT.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
