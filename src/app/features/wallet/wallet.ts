import { lucideCloudOff } from '@ng-icons/lucide';
import { effect, inject, computed, Component } from '@angular/core';

import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';

import { formatTime } from '@utils/format-moment';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Alert } from '@shared/components/alert/alert';
import { StateMessage } from '@shared/components/state-message/state-message';

import { History } from './history/history';
import { ExchangeCard } from './exchange-card/exchange-card';
import { DailyGiftCard } from './daily-gift-card/daily-gift-card';

const SHORTEST_WAIT_MS = 30_000;

@Component({
  imports: [Alert, History, ChipsPipe, PluralPipe, ExchangeCard, StateMessage, DailyGiftCard],
  selector: 'app-wallet',
  templateUrl: './wallet.html',
  host: {
    class: 'flex flex-col gap-6 lg:gap-8',
    '(document:visibilitychange)': 'refreshWhenVisible()',
  },
})
export class Wallet {
  private readonly walletStore = inject(WalletStore);

  protected readonly icons = { cloudOff: lucideCloudOff };

  protected readonly me = inject(SessionStore).me;

  protected readonly wallet = this.walletStore.wallet;

  protected readonly loading = this.walletStore.loading;

  protected readonly usedPercent = computed(() => {
    const cashOut = this.wallet()?.exchange.cashOut;

    return cashOut ? (100 * cashOut.usedPoints) / cashOut.limitPoints : 0;
  });

  private readonly resetsAt = computed(() => this.wallet()?.exchange.cashOut.resetsAt);

  protected readonly resetTime = computed(() => {
    const resetsAt = this.resetsAt();

    return resetsAt ? formatTime(resetsAt) : '';
  });

  constructor() {
    this.refresh();

    effect((onCleanup) => {
      const resetsAt = this.resetsAt();

      if (!resetsAt || this.loading()) {
        return;
      }

      const wait = Math.max(Date.parse(resetsAt) - Date.now(), SHORTEST_WAIT_MS);
      const timer = setTimeout(() => this.refresh(), wait);

      onCleanup(() => clearTimeout(timer));
    });
  }

  protected refreshWhenVisible(): void {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  }

  protected reload(): void {
    this.walletStore.reload();
  }

  private refresh(): void {
    if (this.wallet()) {
      this.walletStore.reload();
    }
  }
}
