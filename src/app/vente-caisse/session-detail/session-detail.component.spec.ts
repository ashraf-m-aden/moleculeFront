import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { SessionDetailComponent } from './session-detail.component';
import { CODE_ESPECES } from 'core/types/TypePaiement';
import { environment } from 'environments/environment';

describe('SessionDetailComponent : moyens à compter', () => {
  it('propose les espèces, les moyens vendus et les moyens remboursés', () => {
    TestBed.configureTestingModule({
      imports: [SessionDetailComponent, TranslateModule.forRoot()],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 's1' }) } } },
      ],
    });
    const composant = TestBed.createComponent(SessionDetailComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const vente = (typePaiement: string, statut = 'finalisee') => ({ statut, paiements: [{ typePaiement, montant: 100 }] });

    http.expectOne(`${environment.apiUrl}/types-paiement`).flush([
      { _id: 'esp', nom: 'Espèces', code: CODE_ESPECES },
      { _id: 'cb', nom: 'Carte', code: 'CARTE' },
      { _id: 'mob', nom: 'Mobile', code: 'MOBILE' },
      { _id: 'vir', nom: 'Virement', code: 'VIREMENT' },
    ]);
    http.expectOne(`${environment.apiUrl}/sessions-caisse/s1`).flush({ _id: 's1', statut: 'ouverte' });
    http.expectOne((r) => r.params.get('sessionCaisse') === 's1').flush([vente('cb'), vente('vir', 'annulee')]);
    http.expectOne((r) => r.params.get('sessionRemboursement') === 's1').flush([vente('mob', 'annulee')]);

    expect(composant.comptage.map((l) => l.typePaiement)).toEqual(['esp', 'cb', 'mob']);
  });
});
