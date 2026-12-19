import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './services/auth.guard';

// Une route = une page du sitemap.
// loadComponent charge chaque page seulement quand on la visite (lazy loading) : le site démarre plus vite.
// "title" change le titre de l'onglet du navigateur.
// canActivate: authGuard = page réservée aux utilisateurs connectés.
export const routes: Routes = [
  {
    path: '',
    title: 'Seconde Page – Livres scolaires d’occasion',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'livres',
    title: 'Livres – Seconde Page',
    loadComponent: () => import('./pages/books/books').then((m) => m.Books),
  },
  {
    path: 'livres/:id',
    title: 'Détail du livre – Seconde Page',
    loadComponent: () => import('./pages/book-detail/book-detail').then((m) => m.BookDetail),
  },
  {
    path: 'lots',
    title: 'Lots par classe – Seconde Page',
    loadComponent: () => import('./pages/lots/lots').then((m) => m.Lots),
  },
  {
    path: 'publier',
    canActivate: [authGuard],
    title: 'Publier un livre – Seconde Page',
    loadComponent: () => import('./pages/publish/publish').then((m) => m.Publish),
  },
  {
    path: 'publier/confirmation',
    canActivate: [authGuard],
    title: 'Livre publié – Seconde Page',
    loadComponent: () =>
      import('./pages/publish-confirmation/publish-confirmation').then(
        (m) => m.PublishConfirmation,
      ),
  },
  {
    path: 'souhaits',
    canActivate: [authGuard],
    title: 'Mes souhaits – Seconde Page',
    loadComponent: () => import('./pages/wishlist/wishlist').then((m) => m.Wishlist),
  },
  {
    path: 'mon-espace',
    canActivate: [authGuard],
    title: 'Mon espace – Seconde Page',
    loadComponent: () => import('./pages/my-space/my-space').then((m) => m.MySpace),
  },
  {
    path: 'a-propos',
    title: 'À propos – Seconde Page',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
  },
  {
    path: 'contact',
    title: 'Contact – Seconde Page',
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    title: 'Connexion – Seconde Page',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '**',
    title: 'Page introuvable – Seconde Page',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
