import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Pilotage } from 'core/types/Pilotage';

@Injectable({ providedIn: 'root' })
export class PilotageService {
  private readonly http = inject(HttpClient);

  /** `debut` et `fin` sont des jours locaux `yyyy-MM-dd`, tous deux inclus. */
  indicateurs(debut: string, fin: string): Observable<Pilotage> {
    const borne = new Date(`${fin}T00:00:00`);
    borne.setDate(borne.getDate() + 1);
    const params = new HttpParams()
      .set('debut', new Date(`${debut}T00:00:00`).toISOString())
      .set('fin', borne.toISOString())
      .set('fuseau', String(new Date().getTimezoneOffset()));
    return this.http.get<Pilotage>(`${environment.apiUrl}/pilotage`, { params });
  }
}
