import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { EntreeJournal } from 'core/types/Journal';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class JournalService {
  private readonly http = inject(HttpClient);

  listPagine(query: Record<string, string | number>): Observable<Page<EntreeJournal>> {
    let params = new HttpParams();
    for (const [cle, valeur] of Object.entries(query)) if (valeur !== '') params = params.set(cle, String(valeur));
    return this.http.get<EntreeJournal[]>(`${environment.apiUrl}/journal`, { params, observe: 'response' }).pipe(
      map((reponse) => ({ items: reponse.body ?? [], total: Number(reponse.headers.get('X-Total-Count') ?? 0) })),
    );
  }

  acteurs(): Observable<{ _id: string; nom: string }[]> {
    return this.http.get<{ _id: string; nom: string }[]>(`${environment.apiUrl}/journal/acteurs`);
  }

  enveloppe(id: string): Observable<EntreeJournal[]> {
    return this.http.get<EntreeJournal[]>(`${environment.apiUrl}/enveloppes/${id}/journal`);
  }
}
