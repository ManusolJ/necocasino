import { input, output, computed, Component } from '@angular/core';

import type { FarmExpansion } from '@models/farm-expansion';

import { formatWait } from '@utils/format-wait';

import { Coin } from '@shared/components/coin/coin';
import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';

const HOUR_MS = 3_600_000;

@Component({
  imports: [Coin, ChipsPipe, PluralPipe],
  selector: 'app-works',
  host: { class: 'flex flex-col gap-3' },
  templateUrl: './works.html',
})
export class Works {
  readonly expansion = input.required<FarmExpansion | null>();

  readonly buildingEndsAt = input.required<string | null>();

  readonly chips = input.required<number>();

  readonly bricks = input.required<number>();

  readonly now = input.required<number>();

  readonly busy = input(false);

  readonly ordered = output();

  private readonly remainingMs = computed(() => {
    const endsAt = this.buildingEndsAt();

    return endsAt ? Math.max(0, Date.parse(endsAt) - this.now()) : 0;
  });

  protected readonly wait = computed(() => formatWait(this.remainingMs()));

  protected readonly progress = computed(() => {
    const hours = this.expansion()?.hours ?? 1;

    return Math.min(1, Math.max(0, 1 - this.remainingMs() / (hours * HOUR_MS)));
  });

  protected readonly affordable = computed(() => {
    const next = this.expansion();

    return next !== null && this.chips() >= next.chips && this.bricks() >= next.bricks;
  });

  protected order(): void {
    if (!this.busy() && this.affordable()) {
      this.ordered.emit();
    }
  }
}
