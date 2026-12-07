import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { VenteService } from 'services/vente-caisse/vente.service';
import { AuthService } from 'services/core/auth.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_ANNULATION_VENTE } from 'core/structure/vente-caisse-roles';
import { Vente, LigneVente, ProduitLigneVente, PaiementVente } from 'core/types/Vente';
import { TypePaiement } from 'core/types/TypePaiement';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';

@Component({
  selector: 'app-vente-detail',
  standalone: true,
  imports: [CommonModule, TranslateModule, AideBoutonComponent, RetourBoutonComponent],
  templateUrl: './vente-detail.component.html',
})
export class VenteDetailComponent {
  private readonly venteService = inject(VenteService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);

  readonly vente = signal<Vente | null>(null);
  readonly loading = signal(false);
  readonly working = signal(false);
  readonly error = signal<string | null>(null);

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.charger();
  }

  peutAnnuler(): boolean {
    return this.vente()?.statut === 'finalisee' && hasAnyRole(this.authService.user()?.roles ?? [], ...ROLES_ANNULATION_VENTE);
  }

  nomProduit(ligne: LigneVente): string {
    return typeof ligne.produit === 'string' ? ligne.produit : (ligne.produit as ProduitLigneVente).nom;
  }

  nomTypePaiement(paiement: PaiementVente): string {
    return typeof paiement.typePaiement === 'string' ? paiement.typePaiement : (paiement.typePaiement as TypePaiement).nom;
  }

  nomUtilisateur(vente: Vente): string {
    return typeof vente.utilisateur === 'string' ? vente.utilisateur : vente.utilisateur.name;
  }

  rendu(paiement: PaiementVente): number | null {
    if (paiement.montantRecu == null) return null;
    const diff = paiement.montantRecu - paiement.montant;
    return diff >= 0 ? diff : null;
  }

  imprimer(): void {
    window.print();
  }

  annuler(): void {
    const motif = prompt(this.translate.instant('VENTE_CAISSE.VENTES.DETAIL.PROMPT_MOTIF_ANNULATION'));
    if (!motif || !motif.trim()) return;

    this.working.set(true);
    this.venteService.annuler(this.id, motif.trim()).subscribe({
      next: () => {
        this.working.set(false);
        this.charger();
      },
      error: (err) => {
        this.working.set(false);
        this.error.set(err?.error?.error ?? 'VENTE_CAISSE.VENTES.DETAIL.ERREUR_ANNULATION');
      },
    });
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.venteService.get(this.id).subscribe({
      next: (vente) => {
        this.vente.set(vente);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('VENTE_CAISSE.VENTES.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }
}
