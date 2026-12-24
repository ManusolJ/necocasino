import { filter, fromEvent } from 'rxjs';
import { inject, DOCUMENT } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export function whenVisible(run: () => void): void {
  const document = inject(DOCUMENT);

  fromEvent(document, 'visibilitychange')
    .pipe(
      filter(() => document.visibilityState === 'visible'),
      takeUntilDestroyed(),
    )
    .subscribe(() => run());
}
