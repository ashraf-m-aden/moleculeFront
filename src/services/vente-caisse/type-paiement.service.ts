import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { TypePaiement } from 'core/types/TypePaiement';

@Injectable({ providedIn: 'root' })
export class TypePaiementService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/types-paiement`;

  list(): Observable<TypePaiement[]> {
    return this.http.get<TypePaiement[]>(this.baseUrl);
  }
}
