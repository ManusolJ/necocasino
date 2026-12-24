import { RouterLink } from '@angular/router';
import { input, inject, computed, Component, linkedSignal } from '@angular/core';

import { WalletStore } from '@core/services/wallet-store';

import type { HomeLead } from '@models/home-lead';

import { Coin } from '@shared/components/coin/coin';
import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { ButtonLink } from '@shared/directives/button-link';
import { GameArt } from '@shared/components/game-art/game-art';

@Component({
  imports: [Coin, GameArt, ChipsPipe, ButtonLink, RouterLink],
  selector: 'app-lead-panel',
  host: { class: 'contents' },
  templateUrl: './lead-panel.html',
})
export class LeadPanel {
  private readonly walletStore = inject(WalletStore);

  readonly lead = input.required<HomeLead | null | undefined>();

  protected readonly walletPending = linkedSignal<boolean, boolean>({
    source: () => this.walletStore.wallet() === null && this.walletStore.loading(),
    computation: (pending, previous) => pending && (previous?.value ?? true),
  });

  protected readonly gift = computed(() => {
    const gift = this.walletStore.wallet()?.dailyGift;

    return gift?.available ? gift : null;
  });

  protected readonly canPlay = computed(() => this.walletStore.chips() !== 0);
}
