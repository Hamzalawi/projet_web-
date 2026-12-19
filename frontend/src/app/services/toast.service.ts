import { Injectable, signal } from '@angular/core';

// Petit message de confirmation qui disparaît tout seul (ex : "Ajouté à vos souhaits")
@Injectable({ providedIn: 'root' })
export class ToastService {
  message = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string) {
    this.message.set(text);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.message.set(''), 3500);
  }
}
