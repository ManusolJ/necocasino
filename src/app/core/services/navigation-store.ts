import type { Navigation, NavigationError } from '@angular/router';

import { Router } from '@angular/router';
import { inject, Service, computed, DOCUMENT, linkedSignal } from '@angular/core';

import { isMissingChunk } from '@utils/is-missing-chunk';

const RELOADED_KEY = 'necocasino-reloaded';

@Service()
export class NavigationStore {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  private readonly failed = linkedSignal<Navigation | null, string | null>({
    source: this.router.lastSuccessfulNavigation,
    computation: () => null,
  });

  readonly failedUrl = this.failed.asReadonly();

  readonly starting = computed(
    () => this.router.lastSuccessfulNavigation() === null && this.failedUrl() === null,
  );

  recover({ url, error }: NavigationError): void {
    if (isMissingChunk(error) && navigator.onLine && this.isFirstReload(url)) {
      this.open(url);
      return;
    }

    this.failed.set(url);
  }

  retry(): void {
    this.open(this.failedUrl() ?? '/');
  }

  private open(url: string): void {
    this.document.location.assign(url);
  }

  private isFirstReload(url: string): boolean {
    try {
      if (sessionStorage.getItem(RELOADED_KEY) === url) {
        return false;
      }

      sessionStorage.setItem(RELOADED_KEY, url);

      return true;
    } catch {
      return false;
    }
  }
}
