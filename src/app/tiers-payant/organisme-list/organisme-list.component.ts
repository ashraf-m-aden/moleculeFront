import { Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { OrganismeService } from 'services/tiers-payant/organisme.service';
import { AuthService } from 'services/core/auth.service';
import { FeedbackService } from 'services/core/feedback.service';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';
import { CHAMPS_PAR_DEFAUT, CHAMPS_PRISE_EN_CHARGE, LIBELLES_CHAMPS, Organisme, OrganismeInput, SoldeOrganisme } from 'core/types/TiersPayant';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

const VIDE: OrganismeInput = { nom: '', tauxPriseEnCharge: 80, contact: '', telephone: '', adresse: '', champs: CHAMPS_PAR_DEFAUT, mentions: { nif: false, banque: false }, enabled: true };

@Component({
  selector: 'app-organisme-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, AideBoutonComponent, ActionIconComponent],
  templateUrl: './organisme-list.component.html',
  styleUrls: ['../../../shared/styles/ecrans.scss', './organisme-list.component.scss'],
})
export class OrganismeListComponent {
  private readonly service = inject(OrganismeService);
  private readonly authService = inject(AuthService);
  private readonly feedback = inject(FeedbackService);

  readonly organismes = signal<Organisme[]>([]);
  readonly soldes = signal<Record<string, SoldeOrganisme>>({});
  readonly error = signal<string | null>(null);
  readonly working = signal(false);
  readonly champs = CHAMPS_PRISE_EN_CHARGE;
  readonly libelles = LIBELLES_CHAMPS;

  private readonly dialog = inject(MatDialog);
  private readonly formulaire = viewChild.required<TemplateRef<unknown>>('formulaire');
  private dialogue?: MatDialogRef<unknown>;

  readonly reglagesPossibles = ['masque', 'facultatif', 'obligatoire'] as const;
  readonly filtre = signal('');
  readonly visibles = computed(() => {
    const q = this.filtre().trim().toLowerCase();
    return this.organismes().filter((o) => o.nom.toLowerCase().includes(q));
  });
  readonly actifs = computed(() => this.organismes().filter((o) => o.enabled).length);
  readonly aFacturer = computed(() => Object.values(this.soldes()).reduce((s, o) => s + o.aFacturer, 0));
  readonly aEncaisser = computed(() => Object.values(this.soldes()).reduce((s, o) => s + o.aEncaisser, 0));

  /** `''` = nouvel organisme. */
  edition = '';
  saisie: OrganismeInput = { ...VIDE };

  constructor() {
    this.charger();
  }

  peutEcrire(): boolean {
    return hasModuleAccess(this.authService.user()?.roles ?? [], ModuleName.CLIENTS, 'ecriture');
  }

  charger(): void {
    this.service.list().subscribe({
      next: (liste) => this.organismes.set(liste),
      error: () => this.error.set('TIERS_PAYANT.ERREUR_CHARGEMENT'),
    });
    this.service.soldes().subscribe((soldes) => this.soldes.set(Object.fromEntries(soldes.map((s) => [s._id, s]))));
  }

  ouvrir(organisme?: Organisme): void {
    this.edition = organisme?._id ?? '';
    this.saisie = organisme
      ? {
          nom: organisme.nom,
          tauxPriseEnCharge: organisme.tauxPriseEnCharge,
          contact: organisme.contact ?? '',
          telephone: organisme.telephone ?? '',
          adresse: organisme.adresse ?? '',
          champs: { ...CHAMPS_PAR_DEFAUT, ...organisme.champs },
          mentions: { nif: !!organisme.mentions?.nif, banque: !!organisme.mentions?.banque },
          enabled: organisme.enabled,
        }
      : { ...VIDE, champs: { ...CHAMPS_PAR_DEFAUT }, mentions: { nif: false, banque: false } };
    this.error.set(null);
    this.dialogue = this.dialog.open(this.formulaire(), { width: '680px', maxWidth: '96vw' });
  }

  fermer(): void {
    this.dialogue?.close();
  }

  demandes(o: Organisme) {
    return this.champs.filter((champ) => o.champs?.[champ] !== 'masque');
  }

  enregistrer(): void {
    this.error.set(null);
    this.working.set(true);
    const appel = this.edition ? this.service.modifier(this.edition, this.saisie) : this.service.creer(this.saisie);
    appel.subscribe({
      next: () => {
        this.working.set(false);
        this.fermer();
        this.feedback.succes('TIERS_PAYANT.ORGANISMES.ENREGISTRE');
        this.charger();
      },
      error: (err) => {
        this.working.set(false);
        this.error.set(err?.error?.error ?? 'TIERS_PAYANT.ERREUR_ENREGISTREMENT');
      },
    });
  }
}
