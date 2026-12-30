import { environment } from 'environments/environment';
import { version } from '../../../../package.json';
import { Component, computed, effect, inject, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from 'services/core/auth.service';
import { accessibleDashboardModules } from 'core/structure/dashboard-modules';
import { ModuleIconComponent } from 'shared/module-icon/module-icon.component';
import { LogoComponent } from 'shared/logo/logo.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslateModule, ModuleIconComponent, LogoComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  /** Celle de package.json : la changer avec `npm version patch`. */
  readonly version = version;
  readonly demo = environment.demo;
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  @Input() collapsed = false;
  @Input() isSmallScreen = false;
  @Input() mobileOpen = false;
  @Output() readonly closeMobile = new EventEmitter<void>();

  readonly user = this.authService.user;

  // Une sidebar sert à naviguer vers de vrais écrans — contrairement au
  // tableau de bord, qui montre volontairement aussi les modules "Bientôt"
  // pour prévisualiser la roadmap, un menu ne doit pointer que vers ce qui
  // existe réellement.
  readonly modules = computed(() => accessibleDashboardModules(this.user()?.roles ?? []).filter((m) => m.disponible));

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /**
   * Seule source de vérité pour "ce groupe est-il déplié" — jamais un
   * deuxième calcul en parallèle (ex. "ou bien si l'URL matche") qui
   * court-circuiterait silencieusement le clic manuel : un essai précédent
   * faisait exactement ça, et le bouton de bascule devenait un no-op tant
   * qu'on restait sur une sous-page du groupe.
   */
  private readonly expanded = signal<ReadonlySet<string>>(new Set());

  constructor() {
    // Déplie une fois le groupe qui contient la route d'arrivée (ex. arriver
    // directement sur /referentiel/fournisseurs) — ensuite le clic manuel a
    // pleine autorité, y compris pour refermer le groupe actif.
    effect(() => {
      const url = this.currentUrl();
      for (const m of this.modules()) {
        if (m.subLinks?.some((link) => url.startsWith(link.routerLink[0]))) {
          this.expanded.update((set) => (set.has(m.module) ? set : new Set(set).add(m.module)));
        }
      }
    });
  }

  isExpanded(moduleKey: string): boolean {
    return this.expanded().has(moduleKey);
  }

  /** Rail à icônes seules : pas de place pour une sous-liste, chaque entrée navigue directement. */
  get iconOnly(): boolean {
    return this.collapsed && !this.isSmallScreen;
  }

  toggle(moduleKey: string): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(moduleKey)) {
        next.delete(moduleKey);
      } else {
        next.add(moduleKey);
      }
      return next;
    });
  }

  onNavigate(): void {
    // En mobile le panneau recouvre le contenu : le laisser ouvert cacherait
    // la page qu'on vient d'atteindre.
    if (this.isSmallScreen) this.closeMobile.emit();
  }

  logout(): void {
    this.authService.logout().subscribe(() => this.router.navigate(['/connection']));
  }
}
