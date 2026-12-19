import { Component, input } from '@angular/core';

// Titre de page : même présentation sur toutes les pages
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.html',
})
export class PageHeader {
  title = input.required<string>();
  subtitle = input('');
}
