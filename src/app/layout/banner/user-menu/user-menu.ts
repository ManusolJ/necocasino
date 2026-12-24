import type { ElementRef } from '@angular/core';

import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { inject, signal, computed, Component, viewChild } from '@angular/core';
import {
  lucideSun,
  lucideInfo,
  lucideMoon,
  lucideUsers,
  lucideLogOut,
  lucideChevronDown,
  lucideSlidersHorizontal,
} from '@ng-icons/lucide';

import { SoundStore } from '@core/services/sound-store';
import { ThemeStore } from '@core/services/theme-store';
import { SessionStore } from '@core/services/session-store';

import { volumeIcon } from '@utils/volume-icon';

import { Alert } from '@shared/components/alert/alert';

import { VolumeSlider } from '../volume-slider/volume-slider';

@Component({
  imports: [Alert, NgIcon, RouterLink, VolumeSlider],
  selector: 'app-user-menu',
  host: { class: 'contents', '(click)': 'closeOutside($event)' },
  templateUrl: './user-menu.html',
})
export class UserMenu {
  private readonly soundStore = inject(SoundStore);
  private readonly themeStore = inject(ThemeStore);
  private readonly sessionStore = inject(SessionStore);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly icons = {
    sun: lucideSun,
    info: lucideInfo,
    moon: lucideMoon,
    users: lucideUsers,
    logOut: lucideLogOut,
    chevronDown: lucideChevronDown,
    sliders: lucideSlidersHorizontal,
  };

  protected readonly me = this.sessionStore.me;

  protected readonly leaving = signal(false);

  protected readonly logOutFailed = signal(false);

  protected readonly isLight = this.themeStore.isLight;

  protected readonly muted = this.soundStore.muted;

  protected readonly soundIcon = computed(() => volumeIcon(this.soundStore.level()));

  protected open(): void {
    this.logOutFailed.set(false);
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected closeOutside(event: Event): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  protected changeTheme(): void {
    this.themeStore.toggle();
  }

  protected toggleSound(): void {
    this.soundStore.toggle();
  }

  protected logOut(): void {
    if (this.leaving()) {
      return;
    }

    this.leaving.set(true);
    this.logOutFailed.set(false);

    this.sessionStore.logOut().subscribe({
      error: () => {
        this.leaving.set(false);
        this.logOutFailed.set(true);
      },
    });
  }
}
