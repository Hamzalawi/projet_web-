import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Pages réservées aux utilisateurs connectés : sinon, direction la page de connexion
// (on retient la page demandée pour y revenir après la connexion).
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  if (inject(AuthService).loggedIn()) return true;
  return router.createUrlTree(['/connexion'], { queryParams: { retour: state.url } });
};

// Page de connexion : inutile si on est déjà connecté
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService).loggedIn() ? router.createUrlTree(['/mon-espace']) : true;
};
