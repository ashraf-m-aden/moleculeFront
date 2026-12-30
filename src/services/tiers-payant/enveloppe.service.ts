import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from 'environments/environment';
import { Enveloppe, Facture } from 'core/types/TiersPayant';

@Injectable({ providedIn: 'root' })
export class EnveloppeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/enveloppes`;

  /** Factures d'un organisme, une par vente prise en charge. */
  factures(organisme: string, dateDebut = '', dateFin = ''): Observable<Facture[]> {
    let params = new HttpParams().set('organisme', organisme);
    if (dateDebut) params = params.set('dateDebut', dateDebut);
    if (dateFin) params = params.set('dateFin', dateFin);
    return this.http.get<Facture[]>(`${environment.apiUrl}/factures-organisme`, { params });
  }

  listPagine(filtre: { organisme?: string; statut?: string; page: number; limite: number }): Observable<{ items: Enveloppe[]; total: number }> {
    let params = new HttpParams().set('page', filtre.page).set('limite', filtre.limite);
    if (filtre.organisme) params = params.set('organisme', filtre.organisme);
    if (filtre.statut) params = params.set('statut', filtre.statut);
    return this.http
      .get<Enveloppe[]>(this.url, { params, observe: 'response' })
      .pipe(map((r) => ({ items: r.body ?? [], total: Number(r.headers.get('X-Total-Count') ?? 0) })));
  }

  get(id: string): Observable<Enveloppe> {
    return this.http.get<Enveloppe>(`${this.url}/${id}`);
  }

  creer(corps: { nom: string; organisme: string; ventes?: string[] }): Observable<Enveloppe> {
    return this.http.post<Enveloppe>(this.url, corps);
  }

  renommer(id: string, nom: string): Observable<Enveloppe> {
    return this.http.put<Enveloppe>(`${this.url}/${id}`, { nom });
  }

  ajouter(id: string, ventes: string[]): Observable<Enveloppe> {
    return this.http.post<Enveloppe>(`${this.url}/${id}/factures`, { ventes });
  }

  retirer(id: string, vente: string): Observable<Enveloppe> {
    return this.http.delete<Enveloppe>(`${this.url}/${id}/factures/${vente}`);
  }

  refuser(id: string, vente: string, motif: string): Observable<Enveloppe> {
    return this.http.post<Enveloppe>(`${this.url}/${id}/factures/${vente}/refus`, { motif });
  }

  regler(id: string, reglement: { montant: number; typePaiement: string; reference?: string }): Observable<Enveloppe> {
    return this.http.post<Enveloppe>(`${this.url}/${id}/reglements`, reglement);
  }

  annuler(id: string, motif: string): Observable<Enveloppe> {
    return this.http.post<Enveloppe>(`${this.url}/${id}/annuler`, { motif });
  }
}
