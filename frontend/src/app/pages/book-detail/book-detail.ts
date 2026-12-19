import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../../components/icon/icon';
import { Spinner } from '../../components/spinner/spinner';
import {
  BookDetail as BookDetailData,
  CONDITION_STYLES,
  Contact,
  DEFAULT_STYLE,
  LEVEL_STYLES,
  contactLines,
} from '../../models/book.model';
import { errorMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { BookService } from '../../services/book.service';
import { FavoritesService } from '../../services/favorites.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-book-detail',
  imports: [RouterLink, Icon, Spinner],
  templateUrl: './book-detail.html',
})
export class BookDetail {
  private route = inject(ActivatedRoute);
  private bookService = inject(BookService);
  private toast = inject(ToastService);
  favorites = inject(FavoritesService);
  auth = inject(AuthService);

  // Numéro du livre pris dans l'adresse : /livres/2
  id = Number(this.route.snapshot.paramMap.get('id'));

  book = signal<BookDetailData | null>(null);
  loading = signal(true);
  error = signal(false);

  // Coordonnées du vendeur : déjà connues si une demande a été faite avant
  contact = signal<Contact | null>(null);
  requesting = signal(false);

  contactLines = computed(() => contactLines(this.contact()));
  levelStyle = computed(() => LEVEL_STYLES[this.book()?.level ?? ''] ?? DEFAULT_STYLE);
  conditionStyle = computed(() => CONDITION_STYLES[this.book()?.condition ?? ''] ?? DEFAULT_STYLE);
  wished = computed(() => this.favorites.has(this.id));
  wishBusy = computed(() => this.favorites.isBusy(this.id));

  constructor() {
    this.bookService.getBook(this.id).subscribe({
      next: (data) => {
        this.book.set(data);
        this.contact.set(data.contact);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  // Les coordonnées du vendeur s'affichent seulement après la demande
  requestBook() {
    this.requesting.set(true);
    this.bookService.requestBook(this.id).subscribe({
      next: (data) => {
        this.contact.set(data.contact);
        this.requesting.set(false);
        this.toast.show('Demande envoyée : voici le contact du vendeur');
      },
      error: (e) => {
        this.requesting.set(false);
        this.toast.show(errorMessage(e, 'La demande a échoué. Réessayez dans un instant.'));
      },
    });
  }

  toggleWish() {
    this.favorites.toggle(this.id);
  }
}
