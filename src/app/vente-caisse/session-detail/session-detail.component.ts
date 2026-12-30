import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { SessionCaisseService } from 'services/vente-caisse/session-caisse.service';
import { TypePaiementService } from 'services/vente-caisse/type-paiement.service';
import { VenteService } from 'services/vente-caisse/vente.service';
import { AuthService } from 'services/core/auth.service';
import { hasAnyRole } from 'core/structure/role';
import { ROLES_FERMETURE_SESSION_AUTRUI } from 'core/structure/vente-caisse-roles';
import { groupePaiement, ORDRE_GROUPES, LIBELLE_GROUPE, GroupePaiement } from 'core/structure/type-paiement-groupes';
import { SessionCaisse, LigneComptage } from 'core/types/SessionCaisse';
import { TypePaiement, CODE_ESPECES } from 'core/types/TypePaiement';
import { AideBoutonComponent } from 'shared/aide/aide-bouton.component';
import { RetourBoutonComponent } from 'shared/retour/retour-bouton.component';
import { ActionIconComponent } from 'shared/action-icon/action-icon.component';

interface LigneComptageFormulaire {
  typePaiement: string;
  nom: string;
  montant: number | null;
}

/** Une ligne de rapprochement enrichie — théorique/compté déjà rapprochés par id, plus l'écart propre à cette ligne (pas seulement le total global). */
interface LigneRapprochement {
  nom: string;
  code: string;
  theorique: number;
  compte: number;
  ecart: number;
}

@Component({
  selector: 'app-session-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, AideBoutonComponent, RetourBoutonComponent, ActionIconComponent],
  templateUrl: './session-detail.component.html',
  styleUrl: './session-detail.component.scss',
})
export class SessionDetailComponent {
  private readonly sessionService = inject(SessionCaisseService);
  private readonly typePaiementService = inject(TypePaiementService);
  private readonly venteService = inject(VenteService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly session = signal<SessionCaisse | null>(null);
  readonly typesPaiement = signal<TypePaiement[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly ORDRE_GROUPES = ORDRE_GROUPES;
  readonly LIBELLE_GROUPE = LIBELLE_GROUPE;

  comptage: LigneComptageFormulaire[] = [];

  private readonly id: string;

  constructor() {
    this.id = this.route.snapshot.paramMap.get('id')!;
    this.typePaiementService.list().subscribe((types) => this.typesPaiement.set(types));
    this.charger();
  }

  nomUtilisateur(session: SessionCaisse): string {
    return typeof session.utilisateur === 'string' ? session.utilisateur : session.utilisateur.name;
  }

  groupeDe(code: string): GroupePaiement {
    return groupePaiement(code);
  }

  /** Lignes de comptage groupées (hors espèces, affiché à part) — un groupe vide ne s'affiche pas. */
  comptageParGroupe(groupe: GroupePaiement): LigneComptageFormulaire[] {
    return this.comptage.filter((l) => {
      const type = this.typesPaiement().find((t) => t._id === l.typePaiement);
      return type?.code !== CODE_ESPECES && this.groupeDe(type?.code ?? '') === groupe;
    });
  }

  ligneEspeces(): LigneComptageFormulaire | undefined {
    return this.comptage.find((l) => {
      const type = this.typesPaiement().find((t) => t._id === l.typePaiement);
      return type?.code === CODE_ESPECES;
    });
  }

  /** Rapprochement théorique/compté par id (pas par position, les deux tableaux ne sont pas garantis dans le même ordre), avec l'écart calculé ligne par ligne. */
  lignesRapprochement(session: SessionCaisse): LigneRapprochement[] {
    const comptageParId = new Map(session.comptageFermeture.map((c) => [this.idDe(c), c.montant]));
    return session.theoriqueFermeture.map((ligne) => {
      const id = this.idDe(ligne);
      const type = typeof ligne.typePaiement === 'string' ? this.typesPaiement().find((t) => t._id === id) : (ligne.typePaiement as TypePaiement);
      const compte = comptageParId.get(id) ?? 0;
      return {
        nom: type?.nom ?? '—',
        code: type?.code ?? '',
        theorique: ligne.montant,
        compte,
        ecart: compte - ligne.montant,
      };
    });
  }

  private idDe(ligne: LigneComptage): string {
    return typeof ligne.typePaiement === 'string' ? ligne.typePaiement : ligne.typePaiement._id;
  }

  peutFermer(): boolean {
    const session = this.session();
    if (!session || session.statut !== 'ouverte') return false;
    const utilisateur = this.authService.user();
    const estSoiMeme = typeof session.utilisateur === 'string' ? session.utilisateur === utilisateur?._id : session.utilisateur._id === utilisateur?._id;
    return estSoiMeme || hasAnyRole(utilisateur?.roles ?? [], ...ROLES_FERMETURE_SESSION_AUTRUI);
  }

  fermer(): void {
    this.saving.set(true);
    this.error.set(null);

    const comptageValide = this.comptage
      .filter((c) => c.montant != null)
      .map((c) => ({ typePaiement: c.typePaiement, montant: Number(c.montant) }));

    this.sessionService.fermer(this.id, { comptage: comptageValide }).subscribe({
      next: (session) => {
        this.session.set(session);
        this.saving.set(false);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'VENTE_CAISSE.SESSIONS.DETAIL.ERREUR_FERMETURE');
      },
    });
  }

  private charger(): void {
    this.loading.set(true);
    this.error.set(null);

    this.sessionService.get(this.id).subscribe({
      next: (session) => {
        this.session.set(session);
        this.loading.set(false);
        if (session.statut === 'ouverte') this.chargerComptageInitial(session);
      },
      error: () => {
        this.error.set('VENTE_CAISSE.SESSIONS.ERREUR_CHARGEMENT');
        this.loading.set(false);
      },
    });
  }

  /**
   * Avant la fermeture, on ne propose de compter que les espèces (toujours,
   * puisqu'un tiroir reste physiquement rempli même sans vente en espèces
   * pendant la session) et les moyens réellement utilisés dans une vente
   * finalisée de cette session — plutôt que les 18 moyens du catalogue à
   * chaque fermeture. Dérivé ici des ventes de la session plutôt que d'un
   * nouvel endpoint : la même somme sera recalculée côté serveur à la
   * fermeture (théoriqueFermeture), ceci ne sert qu'à décider quoi afficher.
   */
  private chargerComptageInitial(session: SessionCaisse): void {
    forkJoin({
      ventes: this.venteService.listPagine({ sessionCaisse: session._id, limite: 1000 }),
      remboursements: this.venteService.listPagine({ sessionRemboursement: session._id, limite: 1000 }),
    }).subscribe(({ ventes, remboursements }) => {
      const mouvementes = new Set<string>();
      for (const vente of [...ventes.items.filter((v) => v.statut === 'finalisee'), ...remboursements.items]) {
        for (const paiement of vente.paiements) {
          if (paiement.montant <= 0) continue;
          mouvementes.add(typeof paiement.typePaiement === 'string' ? paiement.typePaiement : paiement.typePaiement._id);
        }
      }

      const utilises = this.typesPaiement().filter((t) => t.code === CODE_ESPECES || mouvementes.has(t._id));
      this.comptage = utilises.map((t) => ({ typePaiement: t._id, nom: t.nom, montant: null }));
    });
  }
}
