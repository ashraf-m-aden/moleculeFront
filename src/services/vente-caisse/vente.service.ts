import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Vente, VenteInput } from 'core/types/Vente';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class VenteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ventes`;

  creer(input: VenteInput): Observable<Vente> {
    return this.http.post<Vente>(this.baseUrl, input);
  }

  get(id: string): Observable<Vente> {
    return this.http.get<Vente>(`${this.baseUrl}/${id}`);
  }

  listPagine(
    query: {
      sessionCaisse?: string;
      sessionRemboursement?: string;
      statut?: string;
      utilisateur?: string;
      dateDebut?: string;
      dateFin?: string;
      page?: number;
      limite?: number;
    } = {},
  ): Observable<Page<Vente>> {
    let params = new HttpParams();
    if (query.sessionCaisse) params = params.set('sessionCaisse', query.sessionCaisse);
    if (query.sessionRemboursement) params = params.set('sessionRemboursement', query.sessionRemboursement);
    if (query.statut) params = params.set('statut', query.statut);
    if (query.utilisateur) params = params.set('utilisateur', query.utilisateur);
    if (query.dateDebut) params = params.set('dateDebut', query.dateDebut);
    if (query.dateFin) params = params.set('dateFin', query.dateFin);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Vente[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  /** Opérateurs ayant déjà enregistré une vente — pour le filtre de `vente-list`, voir routes/vente.js. */
  listeOperateurs(): Observable<{ _id: string; name: string }[]> {
    return this.http.get<{ _id: string; name: string }[]>(`${this.baseUrl}/operateurs`);
  }

  annuler(id: string, motif: string): Observable<Vente> {
    return this.http.post<Vente>(`${this.baseUrl}/${id}/annuler`, { motif });
  }
}
