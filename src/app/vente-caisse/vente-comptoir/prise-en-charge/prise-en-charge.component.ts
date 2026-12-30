import { Component, Input, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { OrganismeService } from 'services/tiers-payant/organisme.service';
import { CHAMPS_PRISE_EN_CHARGE, LIBELLES_CHAMPS, Organisme } from 'core/types/TiersPayant';
import { PriseEnCharge, reglages } from './prise-en-charge';

/** Choix « organisme » ou « remise gratuite » dans le panneau d'encaissement. */
@Component({
  selector: 'app-prise-en-charge',
  standalone: true,
  imports: [FormsModule, TranslateModule],
  templateUrl: './prise-en-charge.component.html',
  styleUrl: './prise-en-charge.component.scss',
})
export class PriseEnChargeComponent {
  @Input({ required: true }) valeur!: PriseEnCharge;
  @Input() total = 0;
  @Input() peutOffrir = false;

  readonly organismes = signal<Organisme[]>([]);
  readonly libelles = LIBELLES_CHAMPS;

  champsDemandes() {
    return CHAMPS_PRISE_EN_CHARGE.filter((champ) => reglages(this.valeur)[champ] !== 'masque');
  }

  constructor() {
    inject(OrganismeService).list(true).subscribe((liste) => this.organismes.set(liste));
  }

  changerMode(mode: PriseEnCharge['mode']): void {
    this.valeur.mode = mode;
    this.valeur.organisme = null;
    this.valeur.montant = null;
  }

  /** Propose la part maximale ; l'opérateur peut la baisser (plafond de l'organisme). */
  choisir(id: string): void {
    this.valeur.organisme = this.organismes().find((o) => o._id === id) ?? null;
    this.valeur.montant = this.valeur.organisme ? Math.round((this.total * this.valeur.organisme.tauxPriseEnCharge) / 100) : null;
  }
}
