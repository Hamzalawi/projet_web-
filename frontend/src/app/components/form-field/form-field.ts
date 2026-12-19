import { Component, input } from '@angular/core';

// Un champ de formulaire : l'étiquette, le champ (inséré avec <input> ou <select>),
// un texte d'aide et un message d'erreur.
@Component({
  selector: 'app-form-field',
  templateUrl: './form-field.html',
})
export class FormField {
  label = input.required<string>();
  hint = input('');
  error = input('');
  required = input(false);
}
