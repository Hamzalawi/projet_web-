import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../components/page-header/page-header';
import { Steps } from '../../components/steps/steps';

@Component({
  selector: 'app-about',
  imports: [RouterLink, PageHeader, Steps],
  templateUrl: './about.html',
})
export class About {}
