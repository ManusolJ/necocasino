import type { ElementRef } from '@angular/core';

import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { inject, signal, Component, viewChild } from '@angular/core';
import {
  lucideSun,
  lucideInfo,
  lucideMoon,
  lucideLogOut,
  lucideChevronDown,
  lucideSlidersHorizontal,
} from '@ng-icons/lucide';

import { ThemeStore } from '@core/services/theme-store';
import { SessionStore } from '@core/services/session-store';

import { Alert } from '@shared/components/alert/alert';

@Component({
  imports: [Alert, NgIcon, RouterLink],
  selector: 'app-user-menu',
  host: { class: 'contents', '(click)': 'closeOutside($event)' },
  templateUrl: './user-menu.html',
})
export class UserMenu {
  private readonly themeStore = inject(ThemeStore);
  private readonly sessionStore = inject(SessionStore);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly icons = {
    sun: lucideSun,
    info: lucideInfo,
    moon: lucideMoon,
    logOut: lucideLogOut,
    chevronDown: lucideChevronDown,
    sliders: lucideSlidersHorizontal,
  };

  protected readonly me = this.sessionStore.me;

  protected readonly leaving = signal(false);

  protected readonly logOutFailed = signal(false);

  protected readonly isLight = this.themeStore.isLight;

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
