import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { FeedbackService } from 'services/core/feedback.service';
import { AuthService } from 'services/core/auth.service';
import { AlerteService } from 'services/alertes/alerte.service';
import { hasModuleAccess, ModuleName } from 'core/structure/module-access';
import { lienDocumentAlerte, CRITICITE_ALERTE_BADGE } from 'core/structure/alerte-labels';
import { initialesDe } from 'core/structure/initiales';
import { Alerte } from 'core/types/Alerte';

const MOBILE_BREAKPOINT_PX = 1024;
const LIMITE_APERCU_NOTIFICATIONS = 5;

// Seuil piloté en JS plutôt que par une media query CSS pure : c'est le choix
// que Totalis a lui-même adopté après coup (voir le commentaire dans
// sidebar.component.html côté Totalis) pour éviter qu'un seuil CSS et un seuil
// JS divergent et laissent une zone où le panneau est en mode mobile sans son
// bouton de fermeture.
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, SidebarComponent, TranslateModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly feedback = inject(FeedbackService);
  private readonly auth = inject(AuthService);
  private readonly alerteService = inject(AlerteService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;
  readonly criticiteBadge = CRITICITE_ALERTE_BADGE;

  readonly isSmallScreen = signal(this.computeIsSmallScreen());
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);

  readonly panneauNotifOuvert = signal(false);
  readonly nombreNonVues = signal(0);
  readonly apercuNotifications = signal<Alerte[]>([]);
  readonly chargementApercu = signal(false);

  /**
   * Un rôle sans accès au module Alertes ne voit pas la cloche — inutile
   * d'afficher une icône qui renverrait systématiquement 403. Ce n'est plus
   * le cas du Caissier depuis l'alerte #5 (lot rappelé), dont le §11 fait de
   * « tous les postes » des destinataires : il voit la cloche, et n'y trouve
   * que ce type-là. Seul le Comptable reste exclu du module.
   */
  readonly peutVoirAlertes = computed(() => hasModuleAccess(this.user()?.roles ?? [], ModuleName.ALERTES));

  initiales(): string {
    return initialesDe(this.user()?.name);
  }

  lienDocument(alerte: Alerte): string[] | null {
    // Les rôles sont passés parce qu'être destinataire d'une alerte ne donne
    // pas accès au module de son document — voir lienDocumentAlerte().
    return lienDocumentAlerte(alerte, this.user()?.roles ?? []);
  }

  constructor() {
    // Resynchronise le compte à chaque navigation — pas de planificateur côté
    // serveur (voir molecule-plus-back/CLAUDE.md § module alertes), donc le
    // badge reste approximatif entre deux visites réelles de l'écran /alertes
    // (seul endroit qui redéclenche la détection) : limite connue, pas une
    // omission silencieuse.
    if (this.peutVoirAlertes()) {
      this.rafraichirCompte();
      this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe(() => this.rafraichirCompte());
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    const next = this.computeIsSmallScreen();
    // Repart toujours fermé en traversant le seuil (dans un sens ou l'autre) :
    // sans ça, redimensionner mobile→desktop→mobile pouvait rouvrir le
    // panneau tout seul, sur un `mobileOpen` resté vrai depuis la session
    // mobile précédente.
    if (next !== this.isSmallScreen()) {
      this.mobileOpen.set(false);
    }
    this.isSmallScreen.set(next);
  }

  private computeIsSmallScreen(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX;
  }

  toggleSidebar(): void {
    if (this.isSmallScreen()) {
      this.mobileOpen.update((open) => !open);
    } else {
      this.collapsed.update((collapsed) => !collapsed);
    }
  }

  closeMobileSidebar(): void {
    this.mobileOpen.set(false);
  }

  private rafraichirCompte(): void {
    this.alerteService.compte('nouvelle').subscribe((reponse) => this.nombreNonVues.set(reponse.total));
  }

  toggleNotifications(): void {
    const ouverture = !this.panneauNotifOuvert();
    this.panneauNotifOuvert.set(ouverture);
    if (ouverture) this.chargerApercu();
  }

  fermerNotifications(): void {
    this.panneauNotifOuvert.set(false);
  }

  private chargerApercu(): void {
    this.chargementApercu.set(true);
    this.alerteService.listPagine({ statut: 'nouvelle', limite: LIMITE_APERCU_NOTIFICATIONS }).subscribe({
      next: ({ items }) => {
        this.apercuNotifications.set(items);
        this.chargementApercu.set(false);
      },
      error: () => this.chargementApercu.set(false),
    });
  }

  /** Clic sur une notification de l'aperçu : la marque vue, puis suit son lien si elle en a un. */
  ouvrirNotification(alerte: Alerte): void {
    this.alerteService.marquerVue(alerte._id).subscribe(() => {
      this.apercuNotifications.update((liste) => liste.filter((a) => a._id !== alerte._id));
      this.nombreNonVues.update((n) => Math.max(n - 1, 0));
    });

    const lien = this.lienDocument(alerte);
    this.fermerNotifications();
    // Repli sur l'écran des alertes quand le document n'est pas ouvrable par
    // ce rôle (cas réel : un caissier destinataire d'un lot rappelé, qui n'a
    // aucun accès à stock-lots). Avant, le clic fermait le panneau et ne
    // menait nulle part — un geste sans effet visible, qui donne l'impression
    // d'une interface cassée plutôt que d'un droit manquant.
    this.router.navigate(lien ?? ['/alertes']);
  }
}
