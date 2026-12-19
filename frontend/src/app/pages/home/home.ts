import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BookList } from '../../components/book-list/book-list';
import { Icon } from '../../components/icon/icon';
import { Steps } from '../../components/steps/steps';
import { Book, LEVELS } from '../../models/book.model';
import { BookService } from '../../services/book.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, BookList, Icon, Steps],
  templateUrl: './home.html',
})
export class Home {
  private bookService = inject(BookService);
  private router = inject(Router);

  levels = LEVELS;
  latest = signal<Book[]>([]);
  loading = signal(true);
  error = signal(false);

  constructor() {
    // Les 4 derniers livres ajoutés
    this.bookService.getBooks('').subscribe({
      next: (data) => {
        this.latest.set(data.slice(0, 4));
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  // La recherche mène à la page Livres, qui filtre par titre
  search(text: string) {
    this.router.navigate(['/livres'], { queryParams: { q: text.trim() || null } });
  }
}
