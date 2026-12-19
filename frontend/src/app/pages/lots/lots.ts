import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookList } from '../../components/book-list/book-list';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';
import { Book, LEVELS } from '../../models/book.model';
import { BookService } from '../../services/book.service';

@Component({
  selector: 'app-lots',
  imports: [RouterLink, BookList, Icon, PageHeader],
  templateUrl: './lots.html',
})
export class Lots {
  private bookService = inject(BookService);

  books = signal<Book[]>([]);
  loading = signal(true);
  error = signal(false);

  // Un lot par niveau : les livres du niveau et leur prix total
  lots = computed(() =>
    LEVELS.map((level) => {
      const items = this.books().filter((book) => book.level === level);
      return { level, items, total: items.reduce((sum, book) => sum + book.price, 0) };
    }).filter((lot) => lot.items.length > 0),
  );

  constructor() {
    this.bookService.getBooks('').subscribe({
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
