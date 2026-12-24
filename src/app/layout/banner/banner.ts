import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { inject, Component } from '@angular/core';
import { lucideSun, lucideMoon } from '@ng-icons/lucide';

import { ThemeStore } from '@core/services/theme-store';
import { WalletStore } from '@core/services/wallet-store';

import { Coin } from '@shared/components/coin/coin';
import { Logo } from '@shared/components/logo/logo';
import { ChipsPipe } from '@shared/pipes/chips-pipe';

import { UserMenu } from './user-menu/user-menu';
import { SoundControl } from './sound-control/sound-control';

@Component({
  imports: [Coin, Logo, NgIcon, UserMenu, ChipsPipe, RouterLink, SoundControl],
  selector: 'app-banner',
  host: { class: 'contents' },
  templateUrl: './banner.html',
})
export class Banner {
  private readonly themeStore = inject(ThemeStore);
  private readonly walletStore = inject(WalletStore);

  protected readonly icons = { sun: lucideSun, moon: lucideMoon };

  protected readonly chips = this.walletStore.chips;

  protected readonly isLight = this.themeStore.isLight;

  protected changeTheme(): void {
    this.themeStore.toggle();
  }
}
