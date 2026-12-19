import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormField } from '../../components/form-field/form-field';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';

@Component({
  selector: 'app-contact',
  imports: [FormsModule, RouterLink, FormField, Icon, PageHeader],
  templateUrl: './contact.html',
})
export class Contact {
  form = { name: '', email: '', message: '' };
  sent = signal(false);

  submit(f: NgForm) {
    if (f.invalid) return;
    // Envoi simulé : le backend n'a pas encore de route pour les messages
    this.sent.set(true);
  }
}
