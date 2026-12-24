import type { ElementRef } from '@angular/core';

import { NgIcon } from '@ng-icons/core';
import { Subject, debounceTime } from 'rxjs';
import { Router, ActivatedRoute } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { inject, computed, Component, untracked, viewChild, linkedSignal } from '@angular/core';
import {
  lucideHeart,
  lucideUsers,
  lucideSearch,
  lucideCloudOff,
  lucideChevronDown,
} from '@ng-icons/lucide';

import { GameCatalog } from '@core/services/game-catalog';

import type { Option } from '@models/option';
import type { GameMode } from '@models/game-mode';
import type { GameSort } from '@models/game-sort';
import type { GameQuery } from '@models/game-query';
import type { ListedGame } from '@models/listed-game';
import type { PlayerCount } from '@models/player-count';

import { pathOf } from '@utils/path-of';
import { parseGameQuery } from '@utils/parse-game-query';
import { gameQueryParams } from '@utils/game-query-params';

import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Switch } from '@shared/components/switch/switch';
import { GameCard } from '@shared/components/game-card/game-card';
import { PillGroup } from '@shared/components/pill-group/pill-group';
import { StateMessage } from '@shared/components/state-message/state-message';

const TYPING_PAUSE_MS = 300;

@Component({
  imports: [NgIcon, Switch, GameCard, PillGroup, PluralPipe, StateMessage],
  selector: 'app-library',
  templateUrl: './library.html',
  host: { class: 'flex flex-col gap-4 lg:gap-6' },
})
export class Library {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(GameCatalog);

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly icons = {
    heart: lucideHeart,
    users: lucideUsers,
    search: lucideSearch,
    cloudOff: lucideCloudOff,
    chevronDown: lucideChevronDown,
  };

  protected readonly modes: readonly Option<GameMode | undefined>[] = [
    {
      name: 'Todos',
      value: undefined,
    },
    {
      name: 'Un jugador',
      value: 'single',
    },
    {
      name: 'Multijugador',
      value: 'multi',
    },
  ];

  protected readonly playerCounts: readonly Option<PlayerCount>[] = [
    {
      name: '2',
      value: '2',
    },
    {
      name: '3-4',
      value: '3-4',
    },
    {
      name: '5+',
      value: '5+',
    },
  ];

  protected readonly sorts: readonly Option<GameSort>[] = [
    {
      name: 'Nombre',
      value: 'name',
    },
    {
      name: 'Más recientes',
      value: 'newest',
    },
    {
      name: 'Más populares',
      value: 'liked',
    },
  ];

  private readonly params = toSignal(this.route.queryParams, { requireSync: true });

  protected readonly query = computed(() => parseGameQuery(this.params()));

  protected readonly games = this.catalog.list(this.query);

  protected readonly shown = linkedSignal<ListedGame[] | null, ListedGame[] | null>({
    source: () => (this.games.hasValue() ? this.games.value().games : null),
    computation: (games, previous) =>
      games ?? (previous ? previous.value : this.catalog.lastKnown(untracked(this.query))),
  });

  protected readonly onlyFavorites = computed(() => {
    const { q, mode, featured, favorites } = this.query();

    return favorites && !q && !mode && !featured;
  });

  protected readonly onlyMultiplayer = computed(() => {
    const { q, mode, players, featured, favorites } = this.query();

    return mode === 'multi' && !q && !players && !featured && !favorites;
  });

  protected readonly failed = computed(() => this.games.error() && !this.games.isLoading());

  private typing = false;

  protected readonly searchText = linkedSignal<string | undefined, string>({
    source: () => this.query().q,
    computation: (q, previous) => {
      const alreadyShown = previous && (this.typing || (previous.value.trim() || undefined) === q);

      return alreadyShown ? previous.value : (q ?? '');
    },
  });

  private readonly typed = new Subject<void>();

  constructor() {
    this.typed.pipe(debounceTime(TYPING_PAUSE_MS), takeUntilDestroyed()).subscribe(() => {
      this.typing = false;

      if (this.isLeaving()) {
        return;
      }

      this.change({ q: this.searchText().trim() }, true);
    });
  }

  protected sortBy(index: number): void {
    this.change({ sort: this.sorts[index].value });
  }

  protected search(text: string): void {
    this.typing = true;
    this.searchText.set(text);
    this.typed.next();
  }

  protected change(changes: Partial<GameQuery>, replaceUrl = false): void {
    void this.router.navigate([], {
      replaceUrl,
      scroll: 'manual',
      relativeTo: this.route,
      queryParams: gameQueryParams({ ...this.query(), ...changes }),
    });
  }

  protected clear(): void {
    this.searchText.set('');
    this.change({
      q: undefined,
      mode: undefined,
      players: undefined,
      featured: false,
      favorites: false,
    });
    this.title().nativeElement.focus();
  }

  private isLeaving(): boolean {
    const destination = this.router.currentNavigation()?.extractedUrl;

    return destination !== undefined && pathOf(destination) !== pathOf(this.router.url);
  }
}
