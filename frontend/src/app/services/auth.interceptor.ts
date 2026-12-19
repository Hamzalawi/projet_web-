import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

// 1. Ajoute le jeton à chaque requête vers l'API.
// 2. Si le backend répond 401 (session expirée) : déconnecte et renvoie vers la connexion.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const token = auth.token();
  if (token && req.url.startsWith('/api')) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // 401 = connexion requise ou session expirée. On ignore les erreurs de la connexion elle-même
      // (un mauvais mot de passe renvoie aussi 401) et la vérification faite au démarrage (/api/me),
      // qui se déconnecte sans bruit.
      if (error.status === 401 && !req.url.startsWith('/api/auth/')) {
        auth.clear();
        if (req.url !== '/api/me') {
          toast.show(
            token ? 'Votre session a expiré. Reconnectez-vous.' : 'Connectez-vous pour continuer.',
          );
          router.navigate(['/connexion'], { queryParams: { retour: router.url } });
        }
      }
      return throwError(() => error);
    }),
  );
};
