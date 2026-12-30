import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LoginComponent } from './login.component';
import { environment } from 'environments/environment';

describe('LoginComponent : erreurs de connexion', () => {
  function tenter(status: number): string | null {
    TestBed.configureTestingModule({
      imports: [LoginComponent, TranslateModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const composant = TestBed.createComponent(LoginComponent).componentInstance;
    composant.login = 'caissier';
    composant.password = 'faux';
    composant.submit();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/user/login`)
      .flush({}, { status, statusText: 'Erreur' });
    return composant.error();
  }

  it('signale un mauvais mot de passe', () => {
    expect(tenter(401)).toBe('AUTH.LOGIN_ERROR');
  });

  it('dit de patienter quand les essais sont épuisés', () => {
    expect(tenter(429)).toBe('AUTH.LOGIN_TROP_ESSAIS');
  });
});
