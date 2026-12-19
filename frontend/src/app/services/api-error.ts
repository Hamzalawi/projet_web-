import { HttpErrorResponse } from '@angular/common/http';

// Le message à afficher pour une erreur de l'API.
// Le backend renvoie déjà un message en français dans "detail" (ex : « Cet email est déjà utilisé. »).
export function errorMessage(
  error: unknown,
  fallback = 'Une erreur est survenue. Réessayez.',
): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Impossible de joindre le serveur. Le backend est-il lancé ?';
    const detail = error.error?.detail;
    if (typeof detail === 'string') return detail;
  }
  return fallback;
}
