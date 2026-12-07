import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { FeedbackService } from 'services/core/feedback.service';

const MOBILE_BREAKPOINT_PX = 1024;

// Seuil piloté en JS plutôt que par une media query CSS pure : c'est le choix
// que Totalis a lui-même adopté après coup (voir le commentaire dans
// sidebar.component.html côté Totalis) pour éviter qu'un seuil CSS et un seuil
// JS divergent et laissent une zone où le panneau est en mode mobile sans son
// bouton de fermeture.
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TranslateModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly feedback = inject(FeedbackService);

  readonly isSmallScreen = signal(this.computeIsSmallScreen());
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);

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
}
