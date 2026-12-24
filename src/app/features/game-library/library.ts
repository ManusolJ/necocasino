import type { ElementRef } from '@angular/core';

import { NgIcon } from '@ng-icons/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute } from '@angular/router';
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

import { parseGameQuery } from '@utils/parse-game-query';
import { gameQueryParams } from '@utils/game-query-params';

import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Switch } from '@shared/components/switch/switch';
import { GameCard } from '@shared/components/game-card/game-card';
import { SearchBox } from '@shared/components/search-box/search-box';
import { PillGroup } from '@shared/components/pill-group/pill-group';
import { StateMessage } from '@shared/components/state-message/state-message';

@Component({
  imports: [NgIcon, Switch, GameCard, PillGroup, SearchBox, PluralPipe, StateMessage],
  selector: 'app-library',
  templateUrl: './library.html',
  host: { class: 'flex flex-col gap-4 lg:gap-6' },
})
export class Library {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(GameCatalog);

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  private readonly searchBox = viewChild.required(SearchBox);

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

  protected sortBy(index: number): void {
    this.change({ sort: this.sorts[index].value });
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
    this.searchBox().clear();
    this.change({
      q: undefined,
      mode: undefined,
      players: undefined,
      featured: false,
      favorites: false,
    });
    this.title().nativeElement.focus();
  }
}
