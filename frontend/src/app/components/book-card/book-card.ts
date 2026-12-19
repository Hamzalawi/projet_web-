import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../icon/icon';
import { Book, CONDITION_STYLES, DEFAULT_STYLE, LEVEL_STYLES } from '../../models/book.model';
import { FavoritesService } from '../../services/favorites.service';

@Component({
  selector: 'app-book-card',
  imports: [RouterLink, Icon],
  templateUrl: './book-card.html',
})
export class BookCard {
  private favorites = inject(FavoritesService);

  book = input.required<Book>();

  levelStyle = computed(() => LEVEL_STYLES[this.book().level] ?? DEFAULT_STYLE);
  conditionStyle = computed(() => CONDITION_STYLES[this.book().condition] ?? DEFAULT_STYLE);
  wished = computed(() => this.favorites.has(this.book().id));
  busy = computed(() => this.favorites.isBusy(this.book().id));

  toggleWish() {
    this.favorites.toggle(this.book().id);
  }
}
