import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { lucideArrowRight } from '@ng-icons/lucide';
import { input, inject, computed, Component, linkedSignal } from '@angular/core';

import { Stats } from '@core/services/stats';

import type { GameStats } from '@models/game-stats';
import type { PlayerStats } from '@models/player-stats';

import { formatWinRatio } from '@utils/format-win-ratio';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';

@Component({
  imports: [NgIcon, ChipsPipe, PluralPipe, RouterLink],
  selector: 'app-game-results',
  templateUrl: './game-results.html',
  host: { class: 'contents' },
})
export class GameResults {
  readonly kind = input.required<string>();

  protected readonly icons = { arrowRight: lucideArrowRight };

  private readonly stats = inject(Stats).own();

  private readonly lastKnown = linkedSignal<PlayerStats | null, PlayerStats | null>({
    source: () => (this.stats.hasValue() ? this.stats.value() : null),
    computation: (answer, previous) => answer ?? previous?.value ?? null,
  });

  protected readonly loaded = computed(() => this.lastKnown() !== null);

  protected readonly results = computed<GameStats | null>(
    () => this.lastKnown()?.games.find(({ kind }) => kind === this.kind()) ?? null,
  );

  protected readonly ratio = computed(() => {
    const results = this.results();

    return results && results.wins + results.losses > 0
      ? formatWinRatio(results.wins, results.losses)
      : null;
  });
}
