import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { FormField } from '../../components/form-field/form-field';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';
import { CONDITIONS, LEVELS, contactLines } from '../../models/book.model';
import { errorMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { BookService } from '../../services/book.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-publish',
  imports: [FormsModule, FormField, Icon, PageHeader],
  templateUrl: './publish.html',
})
export class Publish {
  private bookService = inject(BookService);
  private toast = inject(ToastService);
  private router = inject(Router);
  auth = inject(AuthService);

  levels = LEVELS;
  conditions = CONDITIONS;

  // Les champs du formulaire sont liés à cet objet.
  // Le vendeur n'est pas envoyé : le backend utilise le compte connecté.
  form = {
    title: '',
    level: 'Lycée',
    condition: 'Bon état',
    price: null as number | null,
    description: '',
  };

  sending = signal(false);
  serverError = signal('');

  // Les coordonnées qui seront montrées aux acheteurs (celles du compte)
  contactLines = () => contactLines(this.auth.user());

  submit(f: NgForm) {
    // Formulaire incomplet : les messages d'erreur s'affichent sous chaque champ
    if (f.invalid) return;

    this.sending.set(true);
    this.serverError.set('');
    const data = {
      ...this.form,
      price: this.form.price ?? 0,
      description: this.form.description.trim() || null,
    };
    this.bookService.addBook(data).subscribe({
      next: () => {
        this.toast.show('Votre livre est en ligne !');
        this.router.navigate(['/publier/confirmation']);
      },
      error: (e) => {
        this.sending.set(false);
        this.serverError.set(errorMessage(e, "Le livre n'a pas pu être publié."));
      },
    });
  }
}
