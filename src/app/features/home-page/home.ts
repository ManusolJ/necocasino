import type { ElementRef } from '@angular/core';

import { lucideDices, lucideCloudOff } from '@ng-icons/lucide';
import {
  effect,
  inject,
  signal,
  computed,
  Component,
  viewChild,
  linkedSignal,
} from '@angular/core';

import { LikeStore } from '@core/services/like-store';
import { GameCatalog } from '@core/services/game-catalog';
import { WalletStore } from '@core/services/wallet-store';

import type { HomeLead } from '@models/home-lead';
import type { HomeAnswer } from '@models/home-answer';
import type { HomeSection } from '@models/home-section';

import { HOME_PAGE_SECTIONS } from '@constants/home-sections';

import { whenVisible } from '@utils/when-visible';
import { pickHomeLists } from '@utils/pick-home-lists';

import { StateMessage } from '@shared/components/state-message/state-message';

import { CardList } from './card-list/card-list';
import { LeadPanel } from './lead-panel/lead-panel';

@Component({
  imports: [CardList, LeadPanel, StateMessage],
  selector: 'app-home',
  templateUrl: './home.html',
  host: {
    class: 'flex flex-col gap-6 lg:gap-8',
  },
})
export class Home {
  private readonly catalog = inject(GameCatalog);
  private readonly likeStore = inject(LikeStore);
  private readonly walletStore = inject(WalletStore);

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly icons = { dices: lucideDices, cloudOff: lucideCloudOff };

  private readonly reads = HOME_PAGE_SECTIONS.map((section) => this.read(section));

  private readonly answers = computed(() => this.reads.map(({ answer }) => answer()));

  protected readonly lists = computed(() => pickHomeLists(this.answers()));

  protected readonly waiting = computed(() => this.answers().some(({ games }) => games === null));

  protected readonly failed = computed(() =>
    this.answers().some(({ games }) => games === 'failed'),
  );

  protected readonly retrying = computed(
    () => this.failed() && this.reads.some(({ games }) => games.isLoading()),
  );

  protected readonly lead = computed(() => this.pickLead());

  protected readonly noFavorites = computed(() => {
    const favorites = this.gamesOf('favorites');
    const liked = this.lists().some(({ games }) =>
      games.some(({ kind }) => this.likeStore.state(kind).answer?.liked),
    );

    return Array.isArray(favorites) && favorites.length === 0 && !liked;
  });

  protected readonly status = computed(() => {
    if (this.waiting() || this.retrying()) {
      return 'Cargando juegos...';
    }

    if (this.failed()) {
      return 'No se pudieron cargar todos los juegos.';
    }

    return this.lists().length > 0 ? 'Juegos cargados.' : 'Todavía no hay juegos en la mesa.';
  });

  private readonly retried = signal(false);

  constructor() {
    this.refresh();
    whenVisible(() => this.refresh());

    effect(() => {
      if (this.retried() && !this.failed()) {
        this.retried.set(false);

        if (document.activeElement?.closest('app-state-message')) {
          this.title().nativeElement.focus();
        }
      }
    });
  }

  protected retry(): void {
    if (this.retrying()) {
      return;
    }

    this.retried.set(true);
    this.reads
      .filter(({ answer }) => answer().games === 'failed')
      .forEach(({ games }) => games.reload());
    this.walletStore.reload();
  }

  private refresh(): void {
    if (!this.walletStore.loading()) {
      this.walletStore.reload();
    }
  }

  private read(section: HomeSection) {
    const games = this.catalog.list(() => section.query);
    const answer = linkedSignal<HomeAnswer['games'], HomeAnswer>({
      source: () => {
        if (games.hasValue()) {
          return games.value().games;
        }

        return games.error() ? 'failed' : null;
      },
      computation: (now, previous) => ({
        section,
        games: now ?? previous?.value.games ?? this.catalog.lastKnown(section.query),
      }),
    });

    return { games, answer };
  }

  private pickLead(): HomeLead | null | undefined {
    const popular = this.gamesOf('popular');
    const favorites = this.gamesOf('favorites');

    if (popular === null || favorites === null) {
      return undefined;
    }

    if (Array.isArray(favorites) && favorites.length > 0) {
      return { game: favorites[0], favorite: true };
    }

    return Array.isArray(popular) && popular.length > 0
      ? { game: popular[0], favorite: false }
      : null;
  }

  private gamesOf(id: string): HomeAnswer['games'] {
    return this.answers().find(({ section }) => section.id === id)?.games ?? null;
  }
}
