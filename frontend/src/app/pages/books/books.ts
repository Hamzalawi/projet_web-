import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BookList } from '../../components/book-list/book-list';
import { Icon } from '../../components/icon/icon';
import { PageHeader } from '../../components/page-header/page-header';
import { Book, LEVELS, normalize } from '../../models/book.model';
import { BookService } from '../../services/book.service';

@Component({
  selector: 'app-books',
  imports: [BookList, Icon, PageHeader],
  templateUrl: './books.html',
})
export class Books {
  private bookService = inject(BookService);
  private route = inject(ActivatedRoute);

  levels = LEVELS;

  // Le niveau et la recherche peuvent venir de l'adresse : /livres?level=Lycée&q=maths
  level = signal(this.route.snapshot.queryParamMap.get('level') ?? '');
  query = signal(this.route.snapshot.queryParamMap.get('q') ?? '');

  books = signal<Book[]>([]);
  loading = signal(true);
  error = signal(false);

  // Livres du niveau choisi dont le titre contient la recherche
  visible = computed(() => {
    const text = normalize(this.query());
    return this.books().filter((book) => normalize(book.title).includes(text));
  });

  constructor() {
    this.load();
  }

  // Charge les livres depuis l'API (le niveau est filtré par le backend)
  load() {
    this.loading.set(true);
    this.error.set(false);
    this.bookService.getBooks(this.level()).subscribe({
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

  chooseLevel(level: string) {
    this.level.set(level);
    this.load();
  }

  reset() {
    this.query.set('');
    this.chooseLevel('');
  }
}
