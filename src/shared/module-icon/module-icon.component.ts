import { Component, Input } from '@angular/core';
import { DashboardModuleIcon } from 'core/structure/dashboard-modules';

// Un seul endroit pour les 9 icônes de module : la sidebar et le tableau de
// bord affichent le même catalogue (core/structure/dashboard-modules.ts),
// dupliquer le SVG dans les deux gabarits aurait fait diverger tôt ou tard
// l'un des deux jeux d'icônes.
@Component({
  selector: 'app-module-icon',
  standalone: true,
  template: `
    @switch (icon) {
      @case ('referentiel') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      }
      @case ('approvisionnement') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7z" /><circle cx="7.5" cy="18" r="1.6" /><circle cx="17.5" cy="18" r="1.6" />
        </svg>
      }
      @case ('stock-lots') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 9l9-5 9 5-9 5-9-5z" /><path d="M3 9v6l9 5 9-5V9" /><path d="M12 14v6" />
        </svg>
      }
      @case ('vente-caisse') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="8" width="18" height="12" rx="2" /><path d="M3 12h18" /><path d="M8 4h8l2 4H6z" />
        </svg>
      }
      @case ('alertes') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3a6 6 0 00-6 6c0 5-2 6-2 7h16c0-1-2-2-2-7a6 6 0 00-6-6z" /><path d="M10 20a2 2 0 004 0" />
        </svg>
      }
      @case ('ordonnances') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M7 3h10v18H7z" /><path d="M9.5 3V1.5h5V3" /><path d="M9.5 9h5M9.5 13h5M9.5 17h3" />
        </svg>
      }
      @case ('clients') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="9" cy="8" r="3.2" /><path d="M3.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5" /><circle cx="18" cy="9" r="2.4" /><path d="M15.5 14.3c2.4.3 4 2.1 4 5.1" />
        </svg>
      }
      @case ('pilotage') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 20V10M11 20V4M18 20v-7" /><path d="M3 20h18" />
        </svg>
      }
      @case ('admin') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 13.5a7.6 7.6 0 000-3l2-1.3-2-3.4-2.3.8a7.7 7.7 0 00-2.6-1.5L14 2.5h-4l-.5 2.6a7.7 7.7 0 00-2.6 1.5l-2.3-.8-2 3.4 2 1.3a7.6 7.6 0 000 3l-2 1.3 2 3.4 2.3-.8c.75.65 1.63 1.17 2.6 1.5l.5 2.6h4l.5-2.6a7.7 7.7 0 002.6-1.5l2.3.8 2-3.4z"
          />
        </svg>
      }
      @case ('parametres') {
        <!-- Glyphe "curseurs de réglage", distinct du rouage déjà utilisé par "admin". -->
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 7h7M15 7h5M4 17h11M19 17h1" /><circle cx="13" cy="7" r="2" /><circle cx="17" cy="17" r="2" />
        </svg>
      }
    }
  `,
})
export class ModuleIconComponent {
  @Input({ required: true }) icon!: DashboardModuleIcon;
}
