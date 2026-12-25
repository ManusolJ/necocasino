import type { ElementRef } from '@angular/core';

import { NgIcon } from '@ng-icons/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  input,
  inject,
  signal,
  effect,
  computed,
  Injector,
  Component,
  DestroyRef,
  linkedSignal,
  viewChildren,
  afterNextRender,
} from '@angular/core';
import {
  lucideGift,
  lucideDices,
  lucideInbox,
  lucideSprout,
  lucideCloudOff,
  lucideArrowUpRight,
  lucideArrowDownLeft,
  lucideSlidersHorizontal,
} from '@ng-icons/lucide';

import { Ledger } from '@core/services/ledger';
import { ExchangeStore } from '@core/services/exchange-store';
import { DailyGiftStore } from '@core/services/daily-gift-store';

import type { Option } from '@models/option';
import type { HistoryDay } from '@models/history-day';
import type { LedgerKind } from '@models/ledger-kind';
import type { HistoryPage } from '@models/history-page';
import type { LedgerEntry } from '@models/ledger-entry';
import type { HistoryGroup } from '@models/history-group';

import { formatDay, formatTime } from '@utils/format-moment';

import { Coin } from '@shared/components/coin/coin';
import { DeltaPipe } from '@shared/pipes/delta-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Alert } from '@shared/components/alert/alert';
import { TabList } from '@shared/components/tab-list/tab-list';
import { StateMessage } from '@shared/components/state-message/state-message';
import { RowPlaceholders } from '@shared/components/row-placeholders/row-placeholders';

const FARM_TITLES: Partial<Record<LedgerKind, string>> = {
  farm_sale: 'Venta a Neco-Arc',
  farm_visit: 'Jornal de la granja',
  farm_build: 'Obra en la granja',
};

const ROUND_LABELS: Partial<Record<LedgerKind, string>> = {
  round_charge: 'Apuesta',
  round_prize: 'Premio',
  round_refund: 'Reembolso',
};

@Component({
  imports: [Coin, Alert, NgIcon, TabList, DeltaPipe, PluralPipe, StateMessage, RowPlaceholders],
  selector: 'app-history',
  templateUrl: './history.html',
  host: { class: 'flex' },
})
export class History {
  private readonly ledger = inject(Ledger);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly exchangeStore = inject(ExchangeStore);
  private readonly dailyGiftStore = inject(DailyGiftStore);

  readonly playerId = input<string>();

  readonly changes = input(0);

  private readonly rows = viewChildren<ElementRef<HTMLLIElement>>('row');

  protected readonly tabs: readonly Option<HistoryGroup>[] = [
    {
      name: 'Todo',
      value: 'all',
    },
    {
      name: 'Cambios',
      value: 'exchanges',
    },
    {
      name: 'Apuestas',
      value: 'rounds',
    },
  ];

  protected readonly icons = {
    bet: lucideDices,
    farm: lucideSprout,
    gift: lucideGift,
    buy: lucideArrowDownLeft,
    inbox: lucideInbox,
    cashOut: lucideArrowUpRight,
    cloudOff: lucideCloudOff,
    adjustment: lucideSlidersHorizontal,
  };

  protected readonly group = signal<HistoryGroup>('all');

  protected readonly latest = this.ledger.latest(this.group, this.playerId);

  protected readonly failed = linkedSignal<boolean | null, boolean>({
    source: () => (this.latest.isLoading() ? null : this.latest.error() !== undefined),
    computation: (failed, previous) => failed ?? previous?.value ?? false,
  });

  protected readonly firstPage = linkedSignal<HistoryPage | null, HistoryPage | null>({
    source: () => (this.latest.hasValue() ? this.latest.value() : null),
    computation: (page, previous) => page ?? (this.failed() ? null : (previous?.value ?? null)),
  });

  private readonly pages = linkedSignal<HistoryPage[]>(() => {
    const first = this.firstPage();

    return first ? [first] : [];
  });

  protected readonly entries = computed(() => this.pages().flatMap((page) => page.entries));

  protected readonly days = computed(() => {
    const now = new Date();
    const days: HistoryDay[] = [];

    for (const entry of this.entries()) {
      const name = formatDay(entry.createdAt, now);
      const last = days.at(-1);

      if (last?.name === name) {
        last.entries.push(entry);
      } else {
        days.push({ name, entries: [entry] });
      }
    }

    return days;
  });

  protected readonly nextBefore = computed(() => this.pages().at(-1)?.nextBefore ?? null);

  protected readonly loadingMore = linkedSignal({
    source: this.firstPage,
    computation: () => false,
  });

  protected readonly loadMoreFailed = linkedSignal({
    source: this.firstPage,
    computation: () => false,
  });

  private readonly stale = linkedSignal<number, boolean>({
    source: () =>
      this.exchangeStore.endedCount() + this.dailyGiftStore.endedCount() + this.changes(),
    computation: (_, previous) => previous !== undefined,
  });

  constructor() {
    effect(() => {
      if (this.stale() && !this.latest.isLoading()) {
        this.stale.set(false);
        this.latest.reload();
      }
    });
  }

  protected reload(): void {
    this.stale.set(true);
  }

  protected loadMore(before: number): void {
    const group = this.group();
    const first = this.firstPage();
    const shown = this.entries().length;

    if (this.loadingMore() || !this.latest.hasValue()) {
      return;
    }

    this.loadingMore.set(true);
    this.loadMoreFailed.set(false);

    this.ledger
      .older(group, before, this.playerId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          if (group === this.group() && first === this.firstPage()) {
            this.pages.update((pages) => [...pages, page]);
            this.loadingMore.set(false);
            afterNextRender(() => this.rows()[shown]?.nativeElement.focus(), {
              injector: this.injector,
            });
          }
        },
        error: () => {
          if (group === this.group() && first === this.firstPage()) {
            this.loadMoreFailed.set(true);
            this.loadingMore.set(false);
          }
        },
      });
  }

  protected title(entry: LedgerEntry): string {
    if (entry.kind === 'buy') {
      return 'Compra de fichas';
    }

    if (entry.kind === 'cash_out') {
      return 'Cambio a puntos';
    }

    if (entry.kind === 'daily_gift') {
      return 'Limosna de Neco-Arc';
    }

    if (entry.kind === 'adjustment') {
      return 'Ajuste de un administrador';
    }

    return FARM_TITLES[entry.kind] ?? entry.gameName ?? 'Juego';
  }

  protected detail(entry: LedgerEntry): string {
    const label = ROUND_LABELS[entry.kind];
    const time = formatTime(entry.createdAt);

    return label ? `${label} - ${time}` : time;
  }
}
