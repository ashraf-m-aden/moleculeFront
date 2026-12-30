import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { OrdonnanceDetailComponent } from './ordonnance-detail.component';
import { DelivranceComptoirService } from 'services/ordonnances/delivrance-comptoir.service';
import { Ordonnance } from 'core/types/Ordonnance';
import { Produit } from 'core/types/Produit';

describe('OrdonnanceDetailComponent : départ au comptoir', () => {
  const ordonnance = {
    _id: 'o1',
    patientNom: 'Fatouma',
    lignes: [{ _id: 'l1', produitPrescrit: 'p1', resteADelivrer: 14 }],
  } as unknown as Ordonnance;
  let composant: OrdonnanceDetailComponent;
  let comptoir: DelivranceComptoirService;
  let navigation: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [OrdonnanceDetailComponent, TranslateModule.forRoot()],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'o1' }) } } },
      ],
    });
    composant = TestBed.createComponent(OrdonnanceDetailComponent).componentInstance;
    comptoir = TestBed.inject(DelivranceComptoirService);
    navigation = spyOn(TestBed.inject(Router), 'navigate');
    composant.produits.set([{ _id: 'p1', enabled: true } as Produit, { _id: 'p2', enabled: true } as Produit]);
  });

  it('envoie les quantités saisies au comptoir, une seule fois', () => {
    composant.saisies = { l1: { quantite: 6, produitDelivre: 'p1', substitutionMotif: '' } };

    composant.delivrerAuComptoir(ordonnance);

    expect(navigation).toHaveBeenCalledWith(['/vente-caisse/comptoir']);
    const [ligne] = comptoir.prendre();
    expect(ligne.quantite).toBe(6);
    expect(ligne.ordonnance).toEqual({ id: 'o1', ligneId: 'l1', patient: 'Fatouma', reste: 14 });
    expect(comptoir.prendre()).toEqual([]);
  });

  it('ne part pas avec une substitution sans motif ou une quantité trop grande', () => {
    for (const saisie of [
      { quantite: 6, produitDelivre: 'p2', substitutionMotif: ' ' },
      { quantite: 15, produitDelivre: 'p1', substitutionMotif: '' },
    ]) {
      composant.saisies = { l1: saisie };
      composant.delivrerAuComptoir(ordonnance);
    }

    expect(navigation).not.toHaveBeenCalled();
    expect(comptoir.prendre()).toEqual([]);
  });
});
