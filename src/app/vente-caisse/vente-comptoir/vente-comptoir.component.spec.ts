import { CHAMPS_PAR_DEFAUT } from 'core/types/TiersPayant';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { VenteComptoirComponent } from './vente-comptoir.component';
import { Produit } from 'core/types/Produit';
import { TypePaiement, CODE_ESPECES } from 'core/types/TypePaiement';

describe('VenteComptoirComponent : encaissement', () => {
  let comptoir: VenteComptoirComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VenteComptoirComponent, TranslateModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    comptoir = TestBed.createComponent(VenteComptoirComponent).componentInstance;
    comptoir.typesPaiement.set([
      { _id: 'esp', nom: 'Espèces', code: CODE_ESPECES } as TypePaiement,
      { _id: 'cb', nom: 'Carte', code: 'CARTE' } as TypePaiement,
    ]);
    comptoir.lignes = [{ produit: { _id: 'p', prixVenteTTC: 500 } as Produit, quantite: 1, motifOrdonnance: '' }];
  });

  it('une ligne liée à une ordonnance n\'a pas besoin de motif, mais ne dépasse pas le reste', () => {
    const ligne = comptoir.lignes[0];
    ligne.produit.ordonnanceObligatoire = true;
    ligne.ordonnance = { id: 'o1', ligneId: 'l1', patient: 'Fatouma', reste: 2 };

    expect(comptoir.ligneBloquee(ligne)).toBeFalse();
    expect(comptoir.depasseOrdonnance(ligne)).toBeFalse();
    ligne.quantite = 3;
    expect(comptoir.depasseOrdonnance(ligne)).toBeTrue();
  });

  it('avec un organisme, le client ne paie que sa part', () => {
    comptoir.priseEnCharge = {
      mode: 'organisme',
      organisme: { _id: 'o', nom: 'CNSS', tauxPriseEnCharge: 80, champs: CHAMPS_PAR_DEFAUT, enabled: true },
      montant: 400,
      beneficiaire: 'Fatouma',
      matricule: '',
      numeroPriseEnCharge: '',
      numeroBon: '',
      motif: '',
    };
    comptoir.paiements = [{ typePaiement: 'esp', montant: null, montantRecu: 100 }];

    expect(comptoir.aPayer()).toBe(100);
    expect(comptoir.peutValider()).toBeTrue();
    comptoir.priseEnCharge.montant = 450; // au-delà du taux
    expect(comptoir.peutValider()).toBeFalse();
  });

  it('une remise gratuite ne demande aucun paiement, mais un motif', () => {
    comptoir.priseEnCharge = { mode: 'gratuit', organisme: null, montant: null, beneficiaire: '', matricule: '', numeroPriseEnCharge: '', numeroBon: '', motif: '' };

    expect(comptoir.aPayer()).toBe(0);
    expect(comptoir.peutValider()).toBeFalse();
    comptoir.priseEnCharge.motif = 'Don';
    expect(comptoir.peutValider()).toBeTrue();
  });

  it('ne valide pas tant que les espèces reçues ne couvrent pas le total', () => {
    comptoir.paiements = [{ typePaiement: 'esp', montant: null, montantRecu: 300 }];

    expect(comptoir.resteAPayer()).toBe(200);
    expect(comptoir.peutValider()).toBeFalse();
  });

  it('crédite le total et rend le surplus des espèces', () => {
    comptoir.paiements = [{ typePaiement: 'esp', montant: null, montantRecu: 1000 }];

    expect(comptoir.montantApplique(0)).toBe(500);
    expect(comptoir.renduTotal()).toBe(500);
    expect(comptoir.peutValider()).toBeTrue();
  });

  it('les espèces ne couvrent que ce que la carte laisse', () => {
    comptoir.paiements = [
      { typePaiement: 'cb', montant: 350, montantRecu: null },
      { typePaiement: 'esp', montant: null, montantRecu: 200 },
    ];

    expect(comptoir.montantApplique(1)).toBe(150);
    expect(comptoir.renduTotal()).toBe(50);
    expect(comptoir.peutValider()).toBeTrue();
  });
});
