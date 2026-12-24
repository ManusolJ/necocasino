import {
  input,
  effect,
  inject,
  computed,
  Component,
  untracked,
  DestroyRef,
  linkedSignal,
} from '@angular/core';

import { DailyGiftStore } from '@core/services/daily-gift-store';

import type { Wallet } from '@models/wallet';

import { API_ERROR_MESSAGES } from '@constants/api-error-messages';

import { formatTime } from '@utils/format-moment';
import { formatChips } from '@utils/format-chips';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { Alert } from '@shared/components/alert/alert';

const UNEXPLAINED_REFUSAL = 'No se pudieron reclamar las fichas. Vuelve a intentarlo.';
const LOST_ANSWER =
  'No sabemos si has recibido las fichas. Vuelve a reclamarlas y no se te darán dos veces.';

@Component({
  imports: [Alert, ChipsPipe],
  selector: 'app-daily-gift-card',
  host: { class: 'flex' },
  templateUrl: './daily-gift-card.html',
})
export class DailyGiftCard {
  private readonly dailyGiftStore = inject(DailyGiftStore);

  readonly wallet = input.required<Wallet>();

  protected readonly sending = computed(() => this.dailyGiftStore.state().sending);

  protected readonly offered = linkedSignal<boolean, boolean>({
    source: () => this.wallet().dailyGift.available || this.sending(),
    computation: (now, previous) => now || (previous?.value ?? false),
  });

  protected readonly resetTime = computed(() => formatTime(this.wallet().dailyGift.resetsAt));

  protected readonly receipt = computed(() => {
    const { receipt } = this.dailyGiftStore.state();

    return receipt && this.wallet().dailyGift.claimed
      ? `Has recibido ${formatChips(receipt.chipsDelta)} fichas.`
      : null;
  });

  protected readonly failure = computed(() => {
    const { lost, refusal } = this.dailyGiftStore.state();

    if (refusal) {
      return API_ERROR_MESSAGES.get(refusal) ?? UNEXPLAINED_REFUSAL;
    }

    return lost ? LOST_ANSWER : null;
  });

  constructor() {
    effect(() => {
      if (this.failure() && !this.wallet().dailyGift.available) {
        untracked(() => this.dailyGiftStore.dismissFailure());
      }
    });

    inject(DestroyRef).onDestroy(() => this.dailyGiftStore.acknowledge());
  }

  protected claim(): void {
    if (this.wallet().dailyGift.available) {
      this.dailyGiftStore.claim();
    }
  }
}
