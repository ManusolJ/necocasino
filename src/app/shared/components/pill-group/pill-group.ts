import type { ElementRef } from '@angular/core';

import { input, effect, output, Component, viewChild, viewChildren } from '@angular/core';

import type { Option } from '@models/option';

@Component({
  imports: [],
  selector: 'app-pill-group',
  templateUrl: './pill-group.html',
  host: { class: 'flex min-w-0' },
})
export class PillGroup<T extends string | undefined> {
  readonly label = input.required<string>();

  readonly options = input.required<readonly Option<T>[]>();

  readonly value = input.required<T | undefined>();

  readonly picked = output<T>();

  private readonly row = viewChild.required<ElementRef<HTMLElement>>('row');

  private readonly pills = viewChildren<ElementRef<HTMLButtonElement>>('pill');

  constructor() {
    effect(() => {
      const picked = this.options().findIndex((option) => option.value === this.value());
      const pill = this.pills()[picked]?.nativeElement;

      if (pill) {
        this.bringIntoView(pill);
      }
    });
  }

  private bringIntoView({ offsetLeft, offsetWidth }: HTMLElement): void {
    const row = this.row().nativeElement;
    const end = offsetLeft + offsetWidth - row.clientWidth;

    row.scrollLeft = Math.max(Math.min(row.scrollLeft, offsetLeft), end);
  }
}
