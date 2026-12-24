import { NgIcon } from '@ng-icons/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { lucideSearchX, lucideCloudOff, lucideMaximize } from '@ng-icons/lucide';
import { input, effect, inject, computed, DOCUMENT, Component, viewChild } from '@angular/core';

import { GameCatalog } from '@core/services/game-catalog';
import { WalletStore } from '@core/services/wallet-store';

import { RISK_LABELS } from '@constants/risk-labels';
import { GAME_TYPE_LABELS } from '@constants/game-type-labels';

import { apiErrorCode } from '@utils/api-error-code';
import { describePlayers } from '@utils/describe-players';

import { Coin } from '@shared/components/coin/coin';
import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { ButtonLink } from '@shared/directives/button-link';
import { StateMessage } from '@shared/components/state-message/state-message';

import { GameFrame } from './game-frame/game-frame';
import { GameResults } from './game-results/game-results';

@Component({
  imports: [Coin, NgIcon, ButtonLink, ChipsPipe, GameFrame, RouterLink, GameResults, StateMessage],
  selector: 'app-game',
  templateUrl: './game.html',
  host: {
    class: 'flex flex-col gap-6 lg:gap-8',
    '(document:visibilitychange)': 'refreshWhenVisible()',
  },
})
export class Game {
  private readonly title = inject(Title);
  private readonly router = inject(Router);
  private readonly catalog = inject(GameCatalog);
  private readonly walletStore = inject(WalletStore);

  readonly kind = input.required<string>();

  protected readonly icons = {
    searchX: lucideSearchX,
    cloudOff: lucideCloudOff,
    maximize: lucideMaximize,
  };

  protected readonly canFillScreen = inject(DOCUMENT).fullscreenEnabled;

  protected readonly game = this.catalog.detail(this.kind);

  protected readonly unknown = computed(() => apiErrorCode(this.game.error()) === 'game_not_found');

  protected readonly facts = computed(() => {
    if (!this.game.hasValue()) {
      return '';
    }

    const { type, risk, players } = this.game.value();

    return [GAME_TYPE_LABELS[type], RISK_LABELS[risk], describePlayers(players)].join(' - ');
  });

  private readonly frame = viewChild(GameFrame);

  protected readonly needsChips = computed(() => this.frame()?.needsChips() ?? false);

  protected readonly gift = computed(() => {
    const gift = this.walletStore.wallet()?.dailyGift;

    return gift?.available ? gift : null;
  });

  constructor() {
    effect(() => {
      if (this.game.hasValue()) {
        this.title.setTitle(`${this.game.value().name} - Necocasino`);
      }
    });
  }

  protected refreshWhenVisible(): void {
    if (document.visibilityState === 'visible' && this.walletStore.wallet()) {
      this.walletStore.reload();
    }
  }

  protected fillScreen(): void {
    this.frame()?.fillScreen();
  }

  protected goToLibrary(): void {
    void this.router.navigateByUrl('/library');
  }
}
