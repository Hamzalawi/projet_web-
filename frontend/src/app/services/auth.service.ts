import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { Registration, User } from '../models/book.model';
import { ToastService } from './toast.service';

interface AuthResponse {
  token: string;
  user: User;
}

const TOKEN_KEY = 'jeton';

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// Connexion, inscription et session de l'utilisateur.
// Le jeton (donné par le backend) est gardé dans le navigateur et envoyé à chaque requête
// par l'intercepteur. Rien d'autre n'est stocké dans le navigateur.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toast = inject(ToastService);

  token = signal<string | null>(readToken());
  user = signal<User | null>(null);

  // Connecté dès qu'un jeton existe (le profil arrive un instant plus tard)
  loggedIn = computed(() => this.token() !== null);

  // Appelée au démarrage de l'application (voir app.config.ts) : si un jeton existe, on récupère
  // le profil. Si le backend le refuse (jeton expiré), l'intercepteur déconnecte sans bruit.
  restore() {
    if (this.token()) {
      this.http
        .get<User>('/api/me')
        .subscribe({ next: (user) => this.user.set(user), error: () => {} });
    }
  }

  register(data: Registration) {
    return this.http.post<AuthResponse>('/api/auth/register', data).pipe(tap((r) => this.save(r)));
  }

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/login', { email, password })
      .pipe(tap((r) => this.save(r)));
  }

  // Déconnexion voulue par l'utilisateur : message puis retour à l'accueil
  logout() {
    this.clear();
    this.toast.show('Vous êtes déconnecté');
    this.router.navigate(['/']);
  }

  // Oublie la session (sans message ni changement de page)
  clear() {
    this.token.set(null);
    this.user.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // rien à faire
    }
  }

  private save(response: AuthResponse) {
    this.token.set(response.token);
    this.user.set(response.user);
    try {
      localStorage.setItem(TOKEN_KEY, response.token);
    } catch {
      // stockage indisponible : la connexion durera jusqu'au rechargement de la page
    }
  }
}
