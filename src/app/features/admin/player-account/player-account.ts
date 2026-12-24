import { NgIcon } from '@ng-icons/core';
import { Router, RouterLink } from '@angular/router';
import { lucideSearchX, lucideCloudOff, lucideArrowLeft } from '@ng-icons/lucide';
import { input, inject, signal, computed, Component, linkedSignal } from '@angular/core';

import { WalletStore } from '@core/services/wallet-store';
import { AdminPlayers } from '@core/services/admin-players';
import { SessionStore } from '@core/services/session-store';

import type { AdminPlayer } from '@models/admin-player';

import { formatMoment } from '@utils/format-moment';
import { apiErrorCode } from '@utils/api-error-code';
import { describeAdminAction } from '@utils/describe-admin-action';

import { Coin } from '@shared/components/coin/coin';
import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Alert } from '@shared/components/alert/alert';
import { History } from '@shared/components/history/history';
import { StateMessage } from '@shared/components/state-message/state-message';

import { AccessCard } from './access-card/access-card';
import { AdjustmentCard } from './adjustment-card/adjustment-card';

@Component({
  imports: [
    Coin,
    Alert,
    NgIcon,
    History,
    ChipsPipe,
    PluralPipe,
    RouterLink,
    AccessCard,
    StateMessage,
    AdjustmentCard,
  ],
  selector: 'app-player-account',
  templateUrl: './player-account.html',
  host: { class: 'flex flex-col gap-6 lg:gap-8' },
})
export class PlayerAccount {
  private readonly router = inject(Router);
  private readonly walletStore = inject(WalletStore);
  private readonly sessionStore = inject(SessionStore);

  readonly id = input.required<string>();

  protected readonly icons = {
    searchX: lucideSearchX,
    cloudOff: lucideCloudOff,
    arrowLeft: lucideArrowLeft,
  };

  protected readonly account = inject(AdminPlayers).find(this.id);

  protected readonly player = linkedSignal<
    { id: string; answer: AdminPlayer | null },
    AdminPlayer | null
  >({
    source: () => ({
      id: this.id(),
      answer: this.account.hasValue() ? this.account.value() : null,
    }),
    computation: ({ id, answer }, previous) =>
      answer ?? (previous?.source.id === id ? previous.value : null),
  });

  private readonly errorCode = computed(() => apiErrorCode(this.account.error()));

  protected readonly refused = computed(() => this.errorCode() === 'not_admin');

  protected readonly missing = computed(() => this.errorCode() === 'player_not_found');

  protected readonly changes = signal(0);

  protected readonly describe = describeAdminAction;

  protected show(player: AdminPlayer): void {
    this.player.set(player);
    this.refresh();
  }

  protected refresh(): void {
    this.account.reload();
    this.changes.update((changes) => changes + 1);

    if (this.id() === this.sessionStore.me()?.user.id) {
      this.walletStore.reload();
    }
  }

  protected momentOf(instant: string): string {
    return formatMoment(instant, new Date());
  }

  protected goToList(): void {
    void this.router.navigateByUrl('/admin/players');
  }
}
