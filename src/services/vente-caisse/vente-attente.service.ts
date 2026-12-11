import { Injectable, signal } from '@angular/core';
import { Produit } from 'core/types/Produit';

// Ventes mises de côté au comptoir (raccourci F8, §8.4) — PAS de réservation
// de stock : c'est la question ouverte de metier-officine.md §17 entrée 20,
// non tranchée, donc ce service ne fait que mémoriser le panier côté
// navigateur. Un panier mis de côté n'immobilise aucun lot ; il peut échouer
// à la reprise si le stock a changé entre-temps, comme une saisie manuelle
// recommencée. Persisté en sessionStorage (pas localStorage) pour ne pas
// survivre au-delà de l'onglet/poste, et par session de caisse (clé incluant
// son id) pour qu'un changement d'opérateur sur le même poste n'hérite pas
// des paniers de la session précédente.

/**
 * Rattachement d'une ligne de caisse à une ligne d'ordonnance enregistrée
 * (§9.2). Alternative au motif de contournement, et pas complément : quand
 * ce rattachement existe, la délivrance est justifiée et `motifOrdonnance`
 * reste vide.
 *
 * Les libellés (`patientNom`, `produitPrescritNom`) sont recopiés ici pour
 * que le ticket mis de côté reste lisible sans refaire un appel réseau au
 * rechargement — même raison que `produit` entier plutôt qu'un id.
 */
export interface RattachementOrdonnance {
  ordonnance: string;
  ligneOrdonnance: string;
  patientNom: string;
  produitPrescritNom: string;
  estSubstitution: boolean;
  substitutionMotif: string;
}

export interface LigneCaisse {
  produit: Produit;
  quantite: number;
  motifOrdonnance: string;
  /**
   * Optionnel à dessein : un ticket mis de côté AVANT l'existence de ce
   * champ est relu sans lui (localStorage, voir l'en-tête de ce fichier).
   */
  ordonnance?: RattachementOrdonnance | null;
}

export interface TicketEnAttente {
  id: string;
  lignes: LigneCaisse[];
  total: number;
  dateMiseDeCote: string;
  utilisateur: string;
}

@Injectable({ providedIn: 'root' })
export class VenteAttenteService {
  readonly tickets = signal<TicketEnAttente[]>([]);

  private sessionCaisseId: string | null = null;

  private cle(sessionCaisseId: string): string {
    return `vente-attente:${sessionCaisseId}`;
  }

  charger(sessionCaisseId: string): void {
    this.sessionCaisseId = sessionCaisseId;
    const brut = sessionStorage.getItem(this.cle(sessionCaisseId));
    this.tickets.set(brut ? JSON.parse(brut) : []);
  }

  private persister(): void {
    if (!this.sessionCaisseId) return;
    sessionStorage.setItem(this.cle(this.sessionCaisseId), JSON.stringify(this.tickets()));
  }

  ajouter(ticket: Omit<TicketEnAttente, 'id' | 'dateMiseDeCote'>): void {
    const nouveau: TicketEnAttente = { ...ticket, id: crypto.randomUUID(), dateMiseDeCote: new Date().toISOString() };
    this.tickets.set([...this.tickets(), nouveau]);
    this.persister();
  }

  /** Retire le panier de la liste et le retourne — `undefined` s'il a déjà été repris/abandonné ailleurs. */
  retirer(id: string): TicketEnAttente | undefined {
    const trouve = this.tickets().find((t) => t.id === id);
    if (trouve) {
      this.tickets.set(this.tickets().filter((t) => t.id !== id));
      this.persister();
    }
    return trouve;
  }
}
