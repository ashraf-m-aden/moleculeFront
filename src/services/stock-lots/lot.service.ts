import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Lot } from 'core/types/Lot';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class LotService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/lots`;

  list(query: { q?: string; produit?: string; statut?: string } = {}): Observable<Lot[]> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.produit) params = params.set('produit', query.produit);
    if (query.statut) params = params.set('statut', query.statut);

    return this.http.get<Lot[]>(this.baseUrl, { params });
  }

  /** Variante paginée pour l'écran de liste — voir ProduitService.listPagine pour le détail du contrat. */
  listPagine(
    query: {
      q?: string;
      produit?: string;
      statut?: string;
      fournisseur?: string;
      peremption?: 'bientot' | 'urgent';
      page?: number;
      limite?: number;
    } = {},
  ): Observable<Page<Lot>> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.produit) params = params.set('produit', query.produit);
    if (query.statut) params = params.set('statut', query.statut);
    if (query.fournisseur) params = params.set('fournisseur', query.fournisseur);
    if (query.peremption) params = params.set('peremption', query.peremption);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Lot[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<Lot> {
    return this.http.get<Lot>(`${this.baseUrl}/${id}`);
  }

  /**
   * Déclare un rappel sanitaire sur un lot (§11 #5, §14) — seule route
   * d'écriture de ce module. Côté serveur : le lot passe à `bloque` (donc
   * hors FEFO, il ne peut plus partir en vente) et une alerte CRITIQUE part
   * vers tous les postes à la détection suivante. Réservée au TITULAIRE
   * (`ROLES_DECLARATION_RAPPEL`).
   */
  declarerRappel(id: string, motif: string): Observable<Lot> {
    return this.http.post<Lot>(`${this.baseUrl}/${id}/rappel`, { motif });
  }
}
