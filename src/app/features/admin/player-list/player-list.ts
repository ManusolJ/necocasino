import { NgIcon } from '@ng-icons/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { inject, computed, Component, viewChild, linkedSignal } from '@angular/core';
import {
  lucideUsers,
  lucideSearch,
  lucideCloudOff,
  lucideChevronDown,
  lucideChevronRight,
} from '@ng-icons/lucide';

import { AdminPlayers } from '@core/services/admin-players';

import type { Option } from '@models/option';
import type { PlayerSort } from '@models/player-sort';
import type { PlayerQuery } from '@models/player-query';
import type { AdminPlayerList } from '@models/admin-player-list';

import { formatMoment } from '@utils/format-moment';
import { apiErrorCode } from '@utils/api-error-code';
import { parsePlayerQuery } from '@utils/parse-player-query';
import { playerQueryParams } from '@utils/player-query-params';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { SearchBox } from '@shared/components/search-box/search-box';
import { StateMessage } from '@shared/components/state-message/state-message';

@Component({
  imports: [NgIcon, ChipsPipe, SearchBox, PluralPipe, RouterLink, StateMessage],
  selector: 'app-player-list',
  templateUrl: './player-list.html',
  host: { class: 'flex flex-col gap-4 lg:gap-6' },
})
export class PlayerList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly searchBox = viewChild.required(SearchBox);

  protected readonly icons = {
    users: lucideUsers,
    search: lucideSearch,
    cloudOff: lucideCloudOff,
    chevronDown: lucideChevronDown,
    chevronRight: lucideChevronRight,
  };

  protected readonly sorts: readonly Option<PlayerSort>[] = [
    {
      name: 'Nombre',
      value: 'name',
    },
    {
      name: 'Más fichas',
      value: 'chips',
    },
    {
      name: 'Último acceso',
      value: 'recent',
    },
  ];

  private readonly params = toSignal(this.route.queryParams, { requireSync: true });

  protected readonly query = computed(() => parsePlayerQuery(this.params()));

  protected readonly players = inject(AdminPlayers).list(this.query);

  protected readonly shown = linkedSignal<AdminPlayerList | null, AdminPlayerList | null>({
    source: () => (this.players.hasValue() ? this.players.value() : null),
    computation: (list, previous) => list ?? previous?.value ?? null,
  });

  protected readonly failed = computed(() => this.players.error() && !this.players.isLoading());

  protected readonly refused = computed(() => apiErrorCode(this.players.error()) === 'not_admin');

  protected sortBy(index: number): void {
    this.change({ sort: this.sorts[index].value });
  }

  protected change(changes: Partial<PlayerQuery>, replaceUrl = false): void {
    void this.router.navigate([], {
      replaceUrl,
      scroll: 'manual',
      relativeTo: this.route,
      queryParams: playerQueryParams({ ...this.query(), ...changes }),
    });
  }

  protected clear(): void {
    this.searchBox().clear();
    this.change({ q: undefined });
  }

  protected momentOf(instant: string): string {
    return formatMoment(instant, new Date());
  }
}
