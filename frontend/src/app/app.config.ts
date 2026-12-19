import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';
import { authInterceptor } from './services/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    // Remonte en haut de la page à chaque changement de page
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    // L'intercepteur ajoute le jeton de connexion à chaque requête vers l'API
    provideHttpClient(withInterceptors([authInterceptor])),
    // Au démarrage : retrouve l'utilisateur connecté grâce au jeton gardé dans le navigateur
    provideAppInitializer(() => inject(AuthService).restore()),
  ],
};
