import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Book, BookDetail, Contact, MyBook, MyRequest, NewBook } from '../models/book.model';

// Toutes les requêtes vers le backend FastAPI sont ici
@Injectable({ providedIn: 'root' })
export class BookService {
  private http = inject(HttpClient);
  private url = '/api/books';

  // --- Livres (publics)
  getBooks(level: string) {
    return this.http.get<Book[]>(this.url, { params: { level } });
  }

  getBook(id: number) {
    return this.http.get<BookDetail>(`${this.url}/${id}`);
  }

  // --- Actions de l'utilisateur connecté
  addBook(book: NewBook) {
    return this.http.post<Book>(this.url, book);
  }

  // Le propriétaire change le statut ("disponible" / "vendu")
  setStatus(id: number, status: 'disponible' | 'vendu') {
    return this.http.patch<Book>(`${this.url}/${id}`, { status });
  }

  deleteBook(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  requestBook(id: number) {
    return this.http.post<{ contact: Contact }>(`${this.url}/${id}/request`, {});
  }

  // --- Mon espace
  myBooks() {
    return this.http.get<MyBook[]>('/api/me/books');
  }

  myRequests() {
    return this.http.get<MyRequest[]>('/api/me/requests');
  }

  // --- Souhaits
  getFavorites() {
    return this.http.get<Book[]>('/api/me/favorites');
  }

  addFavorite(id: number) {
    return this.http.put<void>(`${this.url}/${id}/favorite`, {});
  }

  removeFavorite(id: number) {
    return this.http.delete<void>(`${this.url}/${id}/favorite`);
  }
}
