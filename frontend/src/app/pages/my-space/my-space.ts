import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';
import { Spinner } from '../../components/spinner/spinner';
import { MyBook, MyRequest, contactLines } from '../../models/book.model';
import { errorMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { BookService } from '../../services/book.service';
import { FavoritesService } from '../../services/favorites.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-my-space',
  imports: [RouterLink, Icon, PageHeader, Spinner],
  templateUrl: './my-space.html',
})
export class MySpace {
  private bookService = inject(BookService);
  private toast = inject(ToastService);
  auth = inject(AuthService);
  favorites = inject(FavoritesService);

  myBooks = signal<MyBook[]>([]);
  myRequests = signal<MyRequest[]>([]);
  loading = signal(true);
  error = signal(false);

  busyId = signal<number | null>(null); // annonce en cours de modification
  confirmId = signal<number | null>(null); // annonce dont on demande la confirmation de suppression

  // Les coordonnées du profil, prêtes à afficher
  profileContact = computed(() => contactLines(this.auth.user()));
  contactOf = (request: MyRequest) => contactLines(request.contact);

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    let pending = 2;
    const done = () => {
      if (--pending === 0) this.loading.set(false);
    };
    const fail = () => {
      this.error.set(true);
      done();
    };
    this.bookService
      .myBooks()
      .subscribe({ next: (d) => (this.myBooks.set(d), done()), error: fail });
    this.bookService
      .myRequests()
      .subscribe({ next: (d) => (this.myRequests.set(d), done()), error: fail });
  }

  // Marque l'annonce comme vendue (elle disparaît de la liste publique), ou la remet en vente
  toggleSold(book: MyBook) {
    const status = book.status === 'vendu' ? 'disponible' : 'vendu';
    this.busyId.set(book.id);
    this.bookService.setStatus(book.id, status).subscribe({
      next: () => {
        this.myBooks.update((list) => list.map((b) => (b.id === book.id ? { ...b, status } : b)));
        this.busyId.set(null);
        this.toast.show(
          status === 'vendu' ? 'Annonce marquée comme vendue' : 'Annonce remise en vente',
        );
      },
      error: (e) => {
        this.busyId.set(null);
        this.toast.show(errorMessage(e));
      },
    });
  }

  // La suppression demande une confirmation (deux étapes)
  askDelete(id: number) {
    this.confirmId.set(id);
  }

  cancelDelete() {
    this.confirmId.set(null);
  }

  confirmDelete(book: MyBook) {
    this.busyId.set(book.id);
    this.bookService.deleteBook(book.id).subscribe({
      next: () => {
        this.myBooks.update((list) => list.filter((b) => b.id !== book.id));
        this.busyId.set(null);
        this.confirmId.set(null);
        this.toast.show('Annonce supprimée');
      },
      error: (e) => {
        this.busyId.set(null);
        this.toast.show(errorMessage(e));
      },
    });
  }
}
