import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { environment } from 'environments/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'molecule-plus-front';
  readonly demo = environment.demo;

  constructor() {
    // `TranslateModule.forRoot({ defaultLanguage: 'fr' })` charge le fichier
    // mais ne pose jamais `currentLang` — sans un `use()` explicite, les
    // écrans affichés avant la connexion (login) n'ont aucune garantie
    // fiable de resynchronisation du pipe `translate` une fois le JSON
    // chargé de façon async, et affichent la clé brute au lieu du texte.
    // `AuthService.definirUtilisateur()` appelle bien `use()` après
    // connexion, mais rien ne le faisait avant. Posé ici une seule fois au
    // démarrage, avant toute connexion.
    inject(TranslateService).use('fr');
  }
}
