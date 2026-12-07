import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Inventaire, InventaireInput, InventaireResume } from 'core/types/Inventaire';

@Injectable({ providedIn: 'root' })
export class InventaireService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/inventaires`;

  list(): Observable<InventaireResume[]> {
    return this.http.get<InventaireResume[]>(this.baseUrl);
  }

  get(id: string): Observable<Inventaire> {
    return this.http.get<Inventaire>(`${this.baseUrl}/${id}`);
  }

  creer(input: InventaireInput): Observable<Inventaire> {
    return this.http.post<Inventaire>(this.baseUrl, input);
  }
}
