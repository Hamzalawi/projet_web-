import { Component, input } from '@angular/core';

// Icônes SVG de la charte graphique. Elles sont décoratives : le texte à côté les explique.
@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  host: { 'aria-hidden': 'true' },
})
export class Icon {
  name = input.required<string>();
  size = input(20);
  filled = input(false);
}
