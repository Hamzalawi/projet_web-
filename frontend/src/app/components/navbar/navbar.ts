import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../icon/icon';
import { AuthService } from '../../services/auth.service';
import { FavoritesService } from '../../services/favorites.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './navbar.html',
})
export class Navbar {
  favorites = inject(FavoritesService);
  auth = inject(AuthService);

  // Sur téléphone, le menu est replié et s'ouvre avec le bouton "hamburger"
  open = signal(false);

  toggle() {
    this.open.set(!this.open());
  }

  close() {
    this.open.set(false);
  }
}
