import { Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';

export interface Barre {
  /** Sous la barre ; vide pour ne pas encombrer l'axe. */
  repere: string;
  /** Titre de l'infobulle. */
  libelle: string;
  valeur: number;
}

/** Histogramme à une seule série : une teinte, pas de légende, infobulle au survol et au clavier. */
@Component({
  selector: 'app-barres',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <div class="echelle">{{ maximum() | number }} DJF</div>
    <ol>
      @for (b of barres(); track b.libelle; let i = $index) {
        <li tabindex="0" [attr.aria-label]="b.libelle + ' : ' + (b.valeur | number) + ' DJF'">
          <i [style.height.%]="hauteur(b.valeur)"></i>
          <small>{{ b.repere }}</small>
          <span role="tooltip" [class.droite]="i > barres().length / 2">
            <strong>{{ b.valeur | number }} DJF</strong>
            {{ b.libelle }}
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    :host {
      display: block;
    }

    .echelle {
      padding-bottom: 0.25rem;
      border-bottom: 1px dashed var(--color-gray-200);
      font-size: 0.7rem;
      color: var(--color-text-secondary);
    }

    ol {
      display: flex;
      gap: 2px;
      height: 11rem;
      margin: 0 0 1.25rem;
      padding: 0;
      list-style: none;
      border-bottom: 1px solid var(--color-gray-200);
    }

    li {
      position: relative;
      display: flex;
      flex: 1;
      align-items: flex-end;
      justify-content: center;
      min-width: 0;
    }

    i {
      width: 100%;
      max-width: 2.5rem;
      background: var(--color-primary);
      border-radius: 4px 4px 0 0;
    }

    li:hover i,
    li:focus-visible i {
      filter: brightness(1.2);
    }

    small {
      position: absolute;
      top: calc(100% + 0.25rem);
      font-size: 0.7rem;
      white-space: nowrap;
      color: var(--color-text-secondary);
    }

    [role='tooltip'] {
      position: absolute;
      bottom: 100%;
      left: 0;
      z-index: 1;
      display: none;
      flex-direction: column;
      padding: 0.35rem 0.6rem;
      font-size: 0.75rem;
      white-space: nowrap;
      color: var(--color-text-primary);
      background: var(--color-bg-secondary);
      border: 1px solid var(--color-gray-200);
      border-radius: 6px;
      pointer-events: none;

      &.droite {
        right: 0;
        left: auto;
      }
    }

    li:hover [role='tooltip'],
    li:focus-visible [role='tooltip'] {
      display: flex;
    }
  `,
})
export class BarresComponent {
  readonly barres = input.required<Barre[]>();
  readonly maximum = computed(() => Math.max(0, ...this.barres().map((b) => b.valeur)));

  hauteur(valeur: number): number {
    return this.maximum() ? (valeur / this.maximum()) * 100 : 0;
  }
}
