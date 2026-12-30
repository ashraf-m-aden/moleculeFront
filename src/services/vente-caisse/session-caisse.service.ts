import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { SessionCaisse, OuvertureSessionInput, FermetureSessionInput } from 'core/types/SessionCaisse';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class SessionCaisseService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/sessions-caisse`;

  ouvrir(input: OuvertureSessionInput): Observable<SessionCaisse> {
    return this.http.post<SessionCaisse>(this.baseUrl, input);
  }

  /** 404 si aucune session ouverte pour l'utilisateur courant — à gérer par l'appelant (catchError). */
  courante(): Observable<SessionCaisse> {
    return this.http.get<SessionCaisse>(`${this.baseUrl}/courante`);
  }

  get(id: string): Observable<SessionCaisse> {
    return this.http.get<SessionCaisse>(`${this.baseUrl}/${id}`);
  }

  listPagine(
    query: { statut?: string; ecart?: boolean; poste?: string; dateDebut?: string; dateFin?: string; page?: number; limite?: number } = {},
  ): Observable<Page<SessionCaisse>> {
    let params = new HttpParams();
    if (query.statut) params = params.set('statut', query.statut);
    if (query.ecart) params = params.set('ecart', 'true');
    if (query.poste) params = params.set('poste', query.poste);
    if (query.dateDebut) params = params.set('dateDebut', query.dateDebut);
    if (query.dateFin) params = params.set('dateFin', query.dateFin);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<SessionCaisse[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  fermer(id: string, input: FermetureSessionInput): Observable<SessionCaisse> {
    return this.http.post<SessionCaisse>(`${this.baseUrl}/${id}/fermer`, input);
  }
}
