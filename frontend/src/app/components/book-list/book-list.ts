import { Component, input } from '@angular/core';
import { BookCard } from '../book-card/book-card';
import { Icon } from '../icon/icon';
import { Book } from '../../models/book.model';

// Affiche une grille de livres, avec les 3 états : chargement, liste vide, résultats
@Component({
  selector: 'app-book-list',
  imports: [BookCard, Icon],
  templateUrl: './book-list.html',
})
export class BookList {
  books = input.required<Book[]>();
  loading = input(false);
  emptyTitle = input('Aucun livre pour le moment');
  emptyText = input('');

  // 4 cartes "squelette" affichées pendant le chargement
  skeletons = [1, 2, 3, 4];
}
