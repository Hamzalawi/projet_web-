import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../components/icon/icon';

@Component({
  selector: 'app-publish-confirmation',
  imports: [RouterLink, Icon],
  templateUrl: './publish-confirmation.html',
})
export class PublishConfirmation {}
