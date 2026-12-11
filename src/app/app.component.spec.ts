import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AppComponent } from './app.component';

// Ce fichier était le scaffold du CLI Angular, jamais relu depuis le premier
// commit — et il ne passait pas. Deux pannes distinctes, séparées de cinq
// jours, trouvées en exécutant `ng test` sur des checkouts successifs :
//
//  - `should render title` attendait « Hello, molecule-plus-front » dans un
//    <h1>, le texte du gabarit par défaut du CLI. Ce texte n'a JAMAIS existé
//    ici (`git log -S "Hello,"` sur le template ne renvoie rien) : le
//    template a toujours été `<router-outlet>`. Ce test n'a donc jamais pu
//    passer. Remplacé ci-dessous par une assertion sur le seul comportement
//    réel du composant.
//  - les deux autres ont basculé le jour où `AppComponent` a commencé à
//    injecter `TranslateService` : le TestBed n'avait aucun TranslateStore,
//    et les trois tests échouaient sur une erreur de DI (« No provider for
//    TranslateStore! ») — pas sur le composant.
//
// `TranslateModule.forRoot()` sans loader utilise `TranslateFakeLoader` :
// aucun HttpClient, aucun fichier i18n à charger, le test reste synchrone.
describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent, TranslateModule.forRoot()],
    }).compileComponents();
  });

  it("s'instancie", () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('expose le titre de application', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance.title).toEqual('molecule-plus-front');
  });

  // Le seul comportement que ce composant porte réellement (voir le
  // commentaire de son constructeur) : poser la langue au démarrage, pour que
  // les écrans affichés avant toute connexion n'affichent pas des clés brutes.
  it('applique la langue française au démarrage', () => {
    TestBed.createComponent(AppComponent);
    expect(TestBed.inject(TranslateService).currentLang).toBe('fr');
  });

  it("rend l'exutoire de routage, seul contenu de son template", () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('router-outlet')).toBeTruthy();
  });
});
