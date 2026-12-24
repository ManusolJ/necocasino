import { lucideCloudOff } from '@ng-icons/lucide';
import { effect, inject, signal, computed, DOCUMENT, Component } from '@angular/core';

import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';
import { ExchangeStore } from '@core/services/exchange-store';

import type { Option } from '@models/option';
import type { ExchangeKind } from '@models/exchange-kind';

import { whenVisible } from '@utils/when-visible';

import { Coin } from '@shared/components/coin/coin';
import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { Alert } from '@shared/components/alert/alert';
import { History } from '@shared/components/history/history';
import { TabList } from '@shared/components/tab-list/tab-list';
import { StateMessage } from '@shared/components/state-message/state-message';

import { ExchangeCard } from './exchange-card/exchange-card';
import { DailyGiftCard } from './daily-gift-card/daily-gift-card';

const SHORTEST_WAIT_MS = 30_000;

@Component({
  imports: [Coin, Alert, History, TabList, ChipsPipe, ExchangeCard, StateMessage, DailyGiftCard],
  selector: 'app-wallet',
  templateUrl: './wallet.html',
  host: {
    class: 'flex flex-col gap-6 lg:gap-8',
  },
})
export class Wallet {
  private readonly walletStore = inject(WalletStore);
  private readonly exchangeStore = inject(ExchangeStore);

  protected readonly icons = { cloudOff: lucideCloudOff };

  protected readonly me = inject(SessionStore).me;

  protected readonly wallet = this.walletStore.wallet;

  protected readonly loading = this.walletStore.loading;

  protected readonly exchanges: readonly Option<ExchangeKind>[] = [
    {
      name: 'Comprar fichas',
      value: 'buy',
    },
    {
      name: 'Cambiar a puntos',
      value: 'cash_out',
    },
  ];

  protected readonly exchange = signal(this.unfinishedExchange());

  protected readonly outcomeElsewhere = computed(
    () =>
      this.exchanges.find(({ value }) => value !== this.exchange() && this.hasOutcome(value))?.name,
  );

  private readonly resetsAt = computed(() => this.wallet()?.exchange.cashOut.resetsAt);

  constructor() {
    const document = inject(DOCUMENT);

    this.refresh();
    whenVisible(() => this.refresh());

    effect((onCleanup) => {
      const resetsAt = this.resetsAt();

      if (!resetsAt || this.loading()) {
        return;
      }

      const wait = Math.max(Date.parse(resetsAt) - Date.now(), SHORTEST_WAIT_MS);
      const timer = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          this.refresh();
        }
      }, wait);

      onCleanup(() => clearTimeout(timer));
    });
  }

  protected showExchange(kind: ExchangeKind): void {
    this.exchangeStore.acknowledge(this.exchange());
    this.exchange.set(kind);
  }

  protected reload(): void {
    this.walletStore.reload();
  }

  private refresh(): void {
    if (this.wallet()) {
      this.walletStore.reload();
    }
  }

  private unfinishedExchange(): ExchangeKind {
    const isUnfinished = (kind: ExchangeKind) =>
      this.exchangeStore.state(kind).sending !== null || this.hasOutcome(kind);

    return isUnfinished('cash_out') && !isUnfinished('buy') ? 'cash_out' : 'buy';
  }

  private hasOutcome(kind: ExchangeKind): boolean {
    const { lost, receipt, refusal, sending } = this.exchangeStore.state(kind);

    return sending === null && (lost.length > 0 || receipt !== null || refusal !== null);
  }
}
