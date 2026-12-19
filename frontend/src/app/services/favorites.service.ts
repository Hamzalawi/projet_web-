import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';
import { BookService } from './book.service';
import { errorMessage } from './api-error';
import { ToastService } from './toast.service';

// Les souhaits (cœurs) de l'utilisateur connecté, enregistrés dans la base par le backend.
// Ici on garde seulement les numéros des livres pour afficher l'état de chaque cœur.
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private auth = inject(AuthService);
  private bookService = inject(BookService);
  private toast = inject(ToastService);
  private router = inject(Router);

  ids = signal<number[]>([]);
  count = computed(() => this.ids().length);
  busy = signal<number[]>([]); // livres dont l'ajout / le retrait est en cours

  constructor() {
    // Charge les souhaits quand l'utilisateur est connu, les vide à la déconnexion
    effect(() => {
      if (this.auth.user()) {
        this.bookService.getFavorites().subscribe({
          next: (books) => this.ids.set(books.map((b) => b.id)),
          error: () => {},
        });
      } else {
        this.ids.set([]);
      }
    });
  }

  has(id: number) {
    return this.ids().includes(id);
  }

  isBusy(id: number) {
    return this.busy().includes(id);
  }

  // Ajoute le livre aux souhaits, ou le retire s'il y est déjà
  toggle(id: number) {
    if (!this.auth.loggedIn()) {
      this.toast.show('Connectez-vous pour enregistrer ce livre.');
      this.router.navigate(['/connexion'], { queryParams: { retour: this.router.url } });
      return;
    }
    if (this.isBusy(id)) return;

    const adding = !this.has(id);
    this.busy.update((list) => [...list, id]);
    const call = adding ? this.bookService.addFavorite(id) : this.bookService.removeFavorite(id);
    call.pipe(finalize(() => this.busy.update((list) => list.filter((i) => i !== id)))).subscribe({
      next: () => {
        this.ids.update((list) => (adding ? [...list, id] : list.filter((i) => i !== id)));
        this.toast.show(adding ? 'Ajouté à vos souhaits' : 'Retiré de vos souhaits');
      },
      error: (e) => this.toast.show(errorMessage(e, 'Action impossible pour le moment.')),
    });
  }
}
