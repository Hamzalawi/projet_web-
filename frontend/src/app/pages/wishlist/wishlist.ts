import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookList } from '../../components/book-list/book-list';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';
import { Book } from '../../models/book.model';
import { BookService } from '../../services/book.service';
import { FavoritesService } from '../../services/favorites.service';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink, BookList, Icon, PageHeader],
  templateUrl: './wishlist.html',
})
export class Wishlist {
  private bookService = inject(BookService);
  private favorites = inject(FavoritesService);

  books = signal<Book[]>([]);
  loading = signal(true);
  error = signal(false);

  // Un livre dont on retire le cœur disparaît tout de suite de la liste
  wished = computed(() => this.books().filter((book) => this.favorites.has(book.id)));

  constructor() {
    this.bookService.getFavorites().subscribe({
      next: (data) => {
        this.books.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
