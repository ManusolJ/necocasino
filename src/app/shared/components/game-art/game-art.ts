import { input, signal, computed, Component } from '@angular/core';

import { environment } from '@env/environment';

@Component({
  imports: [],
  selector: 'app-game-art',
  host: { class: 'block size-full min-h-0' },
  templateUrl: './game-art.html',
})
export class GameArt {
  readonly kind = input.required<string>();

  readonly loading = input<'eager' | 'lazy'>('lazy');

  private readonly failedArt = signal<string | null>(null);

  protected readonly art = computed(() => `${environment.gamesUrl}/${this.kind()}/art.svg`);

  protected readonly showArt = computed(() => this.failedArt() !== this.art());

  protected hideArt(): void {
    this.failedArt.set(this.art());
  }
}
