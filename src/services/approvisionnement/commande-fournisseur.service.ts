import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { CommandeFournisseur, CommandeFournisseurInput } from 'core/types/CommandeFournisseur';
import { ReceptionInput, ReceptionResultat } from 'core/types/Reception';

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
