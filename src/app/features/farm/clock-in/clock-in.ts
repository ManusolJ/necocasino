import { input, output, computed, Component } from '@angular/core';

import type { FarmVisit } from '@models/farm-visit';

@Component({
  imports: [],
  selector: 'app-clock-in',
  host: { class: 'flex flex-col gap-3 md:flex-row md:items-center md:gap-6' },
  templateUrl: './clock-in.html',
})
export class ClockIn {
  readonly visit = input.required<FarmVisit>();

  readonly busy = input(false);

  readonly clockedIn = output();

  protected readonly paidDays = computed(() => {
    const { streak, available } = this.visit();

    return available ? streak - 1 : streak;
  });

  protected press(): void {
    if (!this.busy() && this.visit().available) {
      this.clockedIn.emit();
    }
  }
}
