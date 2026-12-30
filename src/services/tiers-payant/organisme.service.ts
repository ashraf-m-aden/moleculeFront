import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Organisme, OrganismeInput, SoldeOrganisme } from 'core/types/TiersPayant';

@Injectable({ providedIn: 'root' })
export class OrganismeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/organismes`;

  list(enabled?: boolean): Observable<Organisme[]> {
    return this.http.get<Organisme[]>(this.url, { params: enabled ? { enabled: true } : {} });
  }

  soldes(): Observable<SoldeOrganisme[]> {
    return this.http.get<SoldeOrganisme[]>(`${this.url}/soldes`);
  }

  creer(input: OrganismeInput): Observable<Organisme> {
    return this.http.post<Organisme>(this.url, input);
  }

  modifier(id: string, input: Partial<OrganismeInput>): Observable<Organisme> {
    return this.http.put<Organisme>(`${this.url}/${id}`, input);
  }
}
