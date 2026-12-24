import { RouterOutlet } from '@angular/router';
import { inject, Component } from '@angular/core';

import { NavigationStore } from '@core/services/navigation-store';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly navigationStore = inject(NavigationStore);

  protected readonly starting = this.navigationStore.starting;

  protected readonly failedUrl = this.navigationStore.failedUrl;

  protected retry(): void {
    this.navigationStore.retry();
  }
}
