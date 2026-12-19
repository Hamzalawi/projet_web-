import { Component, input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  templateUrl: './spinner.html',
})
export class Spinner {
  label = input('Chargement…');
}
