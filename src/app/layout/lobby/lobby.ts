import type { ElementRef } from '@angular/core';

import { Router, RouterOutlet } from '@angular/router';
import { effect, inject, Component, viewChild } from '@angular/core';

import { pathOf } from '@utils/path-of';

import { Banner } from '@layout/banner/banner';
import { Sidebar } from '@layout/sidebar/sidebar';

@Component({
  imports: [RouterOutlet, Sidebar, Banner],
  selector: 'app-lobby',
  templateUrl: './lobby.html',
  host: { class: 'flex flex-1 flex-col lg:flex-row' },
})
export class Lobby {
  private readonly router = inject(Router);

  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  constructor() {
    effect(() => {
      const navigation = this.router.lastSuccessfulNavigation();
      const from = navigation?.previousNavigation?.finalUrl;
      const to = navigation?.finalUrl;

      if (from && to && pathOf(from) !== pathOf(to)) {
        this.content().nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
