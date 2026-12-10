import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { CommandeFournisseur, CommandeFournisseurInput } from 'core/types/CommandeFournisseur';
import { ReceptionInput, ReceptionResultat } from 'core/types/Reception';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class CommandeFournisseurService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/commandes-fournisseur`;

  list(query: { statut?: string; fournisseur?: string } = {}): Observable<CommandeFournisseur[]> {
    let params = new HttpParams();
    if (query.statut) params = params.set('statut', query.statut);
    if (query.fournisseur) params = params.set('fournisseur', query.fournisseur);

    return this.http.get<CommandeFournisseur[]>(this.baseUrl, { params });
  }

  /** Variante paginée pour l'écran de liste — voir ProduitService.listPagine pour le détail du contrat. */
  listPagine(
    query: { statut?: string; fournisseur?: string; dateDebut?: string; dateFin?: string; page?: number; limite?: number } = {},
  ): Observable<Page<CommandeFournisseur>> {
    let params = new HttpParams();
    if (query.statut) params = params.set('statut', query.statut);
    if (query.fournisseur) params = params.set('fournisseur', query.fournisseur);
    if (query.dateDebut) params = params.set('dateDebut', query.dateDebut);
    if (query.dateFin) params = params.set('dateFin', query.dateFin);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<CommandeFournisseur[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<CommandeFournisseur> {
    return this.http.get<CommandeFournisseur>(`${this.baseUrl}/${id}`);
  }

  create(input: CommandeFournisseurInput): Observable<CommandeFournisseur> {
    return this.http.post<CommandeFournisseur>(this.baseUrl, input);
  }

  update(id: string, input: CommandeFournisseurInput): Observable<CommandeFournisseur> {
    return this.http.put<CommandeFournisseur>(`${this.baseUrl}/${id}`, input);
  }

  envoyer(id: string): Observable<CommandeFournisseur> {
    return this.http.post<CommandeFournisseur>(`${this.baseUrl}/${id}/envoyer`, {});
  }

  annuler(id: string): Observable<CommandeFournisseur> {
    return this.http.post<CommandeFournisseur>(`${this.baseUrl}/${id}/annuler`, {});
  }

  clore(id: string): Observable<CommandeFournisseur> {
    return this.http.post<CommandeFournisseur>(`${this.baseUrl}/${id}/clore`, {});
  }

  receptionner(id: string, input: ReceptionInput): Observable<ReceptionResultat> {
    return this.http.post<ReceptionResultat>(`${this.baseUrl}/${id}/reception`, input);
  }
}
