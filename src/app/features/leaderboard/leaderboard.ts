import type { ElementRef } from '@angular/core';

import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { lucideTrophy, lucideSearchX, lucideCloudOff } from '@ng-icons/lucide';
import {
  inject,
  effect,
  computed,
  DOCUMENT,
  Component,
  viewChild,
  linkedSignal,
} from '@angular/core';

import { Stats } from '@core/services/stats';
import { GameCatalog } from '@core/services/game-catalog';

import type { Option } from '@models/option';
import type { Standing } from '@models/standing';
import type { LeaderboardView } from '@models/leaderboard-view';
import type { LeaderboardOrder } from '@models/leaderboard-order';
import type { LeaderboardQuery } from '@models/leaderboard-query';

import { whenVisible } from '@utils/when-visible';
import { formatMoment } from '@utils/format-moment';
import { apiErrorCode } from '@utils/api-error-code';
import { formatWinRatio } from '@utils/format-win-ratio';
import { parseLeaderboardQuery } from '@utils/parse-leaderboard-query';
import { leaderboardQueryParams } from '@utils/leaderboard-query-params';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { ButtonLink } from '@shared/directives/button-link';
import { TabList } from '@shared/components/tab-list/tab-list';
import { PillGroup } from '@shared/components/pill-group/pill-group';
import { StateMessage } from '@shared/components/state-message/state-message';
import { RowPlaceholders } from '@shared/components/row-placeholders/row-placeholders';

const SHORTEST_WAIT_MS = 30_000;

const GENERAL: Option<string | undefined> = { name: 'General', value: undefined };

@Component({
  imports: [
    TabList,
    ChipsPipe,
    PillGroup,
    ButtonLink,
    PluralPipe,
    RouterLink,
    StateMessage,
    RowPlaceholders,
  ],
  selector: 'app-leaderboard',
  templateUrl: './leaderboard.html',
  host: {
    class: 'flex flex-col gap-4 lg:gap-6',
  },
})
export class Leaderboard {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly icons = {
    trophy: lucideTrophy,
    searchX: lucideSearchX,
    cloudOff: lucideCloudOff,
  };

  protected readonly orders: readonly Option<LeaderboardOrder>[] = [
    {
      name: '% de victorias',
      value: 'ratio',
    },
    {
      name: 'Fichas apostadas',
      value: 'chips',
    },
  ];

  private readonly params = toSignal(this.route.queryParams, { requireSync: true });

  protected readonly query = computed(() => parseLeaderboardQuery(this.params()));

  private readonly catalog = inject(GameCatalog).list(() => ({}));

  private readonly games = computed(() =>
    this.catalog.hasValue() ? this.catalog.value().games : [],
  );

  protected readonly gamesFailed = computed(
    () => this.catalog.error() && !this.catalog.isLoading(),
  );

  protected readonly options = computed(() => [
    GENERAL,
    ...this.games().map(({ name, kind }) => ({ name, value: kind })),
  ]);

  protected readonly board = inject(Stats).leaderboard(this.query);

  private readonly answer = linkedSignal<
    LeaderboardView | 'unknown' | 'failed' | null,
    LeaderboardView | 'unknown' | 'failed' | null
  >({
    source: () => {
      if (this.board.hasValue()) {
        return { board: this.board.value(), query: this.query() };
      }

      if (!this.board.error()) {
        return null;
      }

      return apiErrorCode(this.board.error()) === 'game_not_found' ? 'unknown' : 'failed';
    },
    computation: (answer, previous) => answer ?? previous?.value ?? null,
  });

  protected readonly view = computed(() => {
    const answer = this.answer();

    return typeof answer === 'object' ? answer : null;
  });

  protected readonly unknown = computed(() => this.answer() === 'unknown');

  protected readonly failed = computed(() => this.answer() === 'failed');

  protected readonly shown = computed(() => this.view()?.query ?? this.query());

  protected readonly byChips = computed(() => this.shown().by === 'chips');

  protected readonly name = computed(() => {
    const { game } = this.shown();

    return this.options().find(({ value }) => value === game)?.name ?? 'Juego';
  });

  protected readonly ownOdds = computed(() => {
    const { by, game } = this.shown();

    return by === 'chips'
      ? ''
      : this.games()
          .filter(({ kind, risk }) => risk === 'variable' && (!game || kind === game))
          .map(({ name }) => name)
          .join(', ');
  });

  private readonly resetsAt = linkedSignal<string | null, string | null>({
    source: () => (this.board.hasValue() ? this.board.value().resetsAt : null),
    computation: (resetsAt, previous) => resetsAt ?? previous?.value ?? null,
  });

  protected readonly nextReset = computed(() => {
    const resetsAt = this.resetsAt();

    return resetsAt ? formatMoment(resetsAt, new Date()) : null;
  });

  constructor() {
    const document = inject(DOCUMENT);

    whenVisible(() => this.reload());

    effect((onCleanup) => {
      const resetsAt = this.resetsAt();

      if (!resetsAt || this.board.isLoading()) {
        return;
      }

      const wait = Math.max(Date.parse(resetsAt) - Date.now(), SHORTEST_WAIT_MS);
      const timer = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          this.board.reload();
        }
      }, wait);

      onCleanup(() => clearTimeout(timer));
    });
  }

  protected reload(): void {
    this.board.reload();

    if (this.catalog.error()) {
      this.reloadGames();
    }
  }

  protected reloadGames(): void {
    this.catalog.reload();
  }

  protected ratio({ wins, losses }: Standing): string {
    return formatWinRatio(wins, losses);
  }

  protected placeTone(rank: number): string {
    if (rank === 1) {
      return 'bg-accent text-bg';
    }

    return rank <= 3 ? 'border border-accent text-accent' : 'text-muted';
  }

  protected showGeneral(): void {
    this.change({ by: 'ratio' });
    this.title().nativeElement.focus();
  }

  protected change(query: LeaderboardQuery): void {
    void this.router.navigate([], {
      scroll: 'manual',
      relativeTo: this.route,
      queryParams: leaderboardQueryParams(query),
    });
  }
}
