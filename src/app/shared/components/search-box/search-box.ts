import { NgIcon } from '@ng-icons/core';
import { Router } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { lucideSearch } from '@ng-icons/lucide';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { input, inject, output, Component, linkedSignal } from '@angular/core';

import { pathOf } from '@utils/path-of';

const TYPING_PAUSE_MS = 300;

@Component({
  imports: [NgIcon],
  selector: 'app-search-box',
  host: { class: 'block' },
  templateUrl: './search-box.html',
})
export class SearchBox {
  private readonly router = inject(Router);

  readonly label = input.required<string>();

  readonly value = input<string>();

  readonly searched = output<string>();

  protected readonly icons = { search: lucideSearch };

  private typing = false;

  protected readonly text = linkedSignal<string | undefined, string>({
    source: this.value,
    computation: (value, previous) => {
      const alreadyShown =
        previous && (this.typing || (previous.value.trim() || undefined) === value);

      return alreadyShown ? previous.value : (value ?? '');
    },
  });

  private readonly typed = new Subject<void>();

  constructor() {
    this.typed.pipe(debounceTime(TYPING_PAUSE_MS), takeUntilDestroyed()).subscribe(() => {
      this.typing = false;

      if (!this.isLeaving()) {
        this.searched.emit(this.text().trim());
      }
    });
  }

  clear(): void {
    this.text.set('');
  }

  protected type(text: string): void {
    this.typing = true;
    this.text.set(text);
    this.typed.next();
  }

  private isLeaving(): boolean {
    const destination = this.router.currentNavigation()?.extractedUrl;

    return destination !== undefined && pathOf(destination) !== pathOf(this.router.url);
  }
}
