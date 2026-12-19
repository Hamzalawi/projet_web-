import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FormField } from '../../components/form-field/form-field';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';
import { errorMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, FormField, Icon, PageHeader],
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  // Page où revenir après la connexion (ex : /livres/3), seulement si c'est une adresse du site
  private retour = (() => {
    const url = inject(ActivatedRoute).snapshot.queryParamMap.get('retour');
    return url && url.startsWith('/') && !url.startsWith('//') ? url : null;
  })();

  // Une seule page pour se connecter ou créer un compte
  signup = signal(false);
  sending = signal(false);
  serverError = signal('');
  needsLogin = this.retour !== null; // on arrive ici depuis une page réservée

  form = { name: '', email: '', password: '', phone: '', facebook: '', instagram: '' };

  // Au moins un moyen de contact est obligatoire à l'inscription
  hasContact() {
    return [this.form.phone, this.form.facebook, this.form.instagram].some((v) => v.trim() !== '');
  }

  switchMode(signup: boolean) {
    this.signup.set(signup);
    this.serverError.set('');
  }

  submit(f: NgForm) {
    if (f.invalid || (this.signup() && !this.hasContact())) return;

    this.sending.set(true);
    this.serverError.set('');
    const request = this.signup()
      ? this.auth.register({
          ...this.form,
          phone: this.form.phone.trim() || undefined,
          facebook: this.form.facebook.trim() || undefined,
          instagram: this.form.instagram.trim() || undefined,
        })
      : this.auth.login(this.form.email, this.form.password);

    request.subscribe({
      next: (response) => {
        this.toast.show('Bienvenue, ' + response.user.name + ' !');
        this.router.navigateByUrl(this.retour ?? '/mon-espace');
      },
      error: (e) => {
        this.sending.set(false);
        this.serverError.set(errorMessage(e));
      },
    });
  }
}
