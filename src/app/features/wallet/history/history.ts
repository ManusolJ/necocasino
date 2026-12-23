import type { ElementRef } from '@angular/core';

import { NgIcon } from '@ng-icons/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  lucideInbox,
  lucideCloudOff,
  lucideArrowUpRight,
  lucideArrowDownLeft,
} from '@ng-icons/lucide';
import {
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

import { Ledger } from '@core/services/ledger';
import { GameCatalog } from '@core/services/game-catalog';
import { ExchangeStore } from '@core/services/exchange-store';

import type { HistoryTab } from '@models/history-tab';
import type { LedgerKind } from '@models/ledger-kind';
import type { HistoryPage } from '@models/history-page';
import type { LedgerEntry } from '@models/ledger-entry';
import type { HistoryGroup } from '@models/history-group';

import { formatMoment } from '@utils/format-moment';

import { Coin } from '@shared/components/coin/coin';
import { DeltaPipe } from '@shared/pipes/delta-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Alert } from '@shared/components/alert/alert';
import { StateMessage } from '@shared/components/state-message/state-message';

const ROUND_LABELS: Partial<Record<LedgerKind, string>> = {
  round_charge: 'Apuesta',
  round_prize: 'Premio',
  round_refund: 'Reembolso',
};

@Component({
  imports: [Coin, Alert, NgIcon, DeltaPipe, PluralPipe, StateMessage],
  selector: 'app-history',
  templateUrl: './history.html',
  host: { class: 'flex' },
})
export class History {
  private readonly ledger = inject(Ledger);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  private readonly rows = viewChildren<ElementRef<HTMLLIElement>>('row');

  private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  private readonly games = inject(GameCatalog).list(() => ({}));

  private readonly gameNames = computed(
    () =>
      new Map(
        this.games.hasValue() ? this.games.value().games.map(({ kind, name }) => [kind, name]) : [],
      ),
  );

  protected readonly tabs: readonly HistoryTab[] = [
    {
      name: 'Todo',
      group: 'all',
    },
    {
      name: 'Cambios',
      group: 'exchanges',
    },
    {
      name: 'Apuestas',
      group: 'rounds',
    },
  ];

  protected readonly icons = {
    buy: lucideArrowDownLeft,
    inbox: lucideInbox,
    cashOut: lucideArrowUpRight,
    cloudOff: lucideCloudOff,
  };

  protected readonly group = signal<HistoryGroup>('all');

  protected readonly latest = this.ledger.latest(this.group);

  private readonly firstPage = computed(() =>
    this.latest.hasValue() ? this.latest.value() : null,
  );

  private readonly pages = linkedSignal<HistoryPage[]>(() => {
    const first = this.firstPage();

    return first ? [first] : [];
  });

  protected readonly entries = computed(() => this.pages().flatMap((page) => page.entries));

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
    source: inject(ExchangeStore).endedCount,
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

    if (!this.games.hasValue()) {
      this.games.reload();
    }
  }

  protected moveTab(event: Event, step: number): void {
    const index = this.tabs.findIndex((tab) => tab.group === this.group());
    const next = (index + step + this.tabs.length) % this.tabs.length;

    event.preventDefault();
    this.group.set(this.tabs[next].group);
    this.tabButtons()[next].nativeElement.focus();
  }

  protected loadMore(before: number): void {
    const first = this.firstPage();
    const shown = this.entries().length;

    if (this.loadingMore()) {
      return;
    }

    this.loadingMore.set(true);
    this.loadMoreFailed.set(false);

    this.ledger
      .older(this.group(), before)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          if (first === this.firstPage()) {
            this.pages.update((pages) => [...pages, page]);
            this.loadingMore.set(false);
            afterNextRender(() => this.rows()[shown]?.nativeElement.focus(), {
              injector: this.injector,
            });
          }
        },
        error: () => {
          if (first === this.firstPage()) {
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

    return this.gameNames().get(entry.game ?? '') ?? 'Juego';
  }

  protected detail(entry: LedgerEntry): string {
    const label = ROUND_LABELS[entry.kind];
    const moment = formatMoment(entry.createdAt, new Date());

    return label ? `${label} · ${moment}` : moment;
  }
}
