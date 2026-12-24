import type { Observable } from 'rxjs';
import type { HttpResourceRef } from '@angular/common/http';

import { inject, Service } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import type { HistoryPage } from '@models/history-page';
import type { HistoryGroup } from '@models/history-group';

@Service()
export class Ledger {
  private readonly http = inject(HttpClient);

  latest(
    group: () => HistoryGroup,
    playerId: () => string | undefined,
  ): HttpResourceRef<HistoryPage | undefined> {
    return httpResource<HistoryPage>(() => ({
      url: this.urlOf(playerId()),
      params: this.groupParams(group()),
    }));
  }

  older(
    group: HistoryGroup,
    before: number,
    playerId: string | undefined,
  ): Observable<HistoryPage> {
    return this.http.get<HistoryPage>(this.urlOf(playerId), {
      params: { ...this.groupParams(group), before },
    });
  }

  private urlOf(playerId: string | undefined): string {
    const owner = playerId === undefined ? '' : `/admin/players/${encodeURIComponent(playerId)}`;

    return `${environment.apiUrl}/api${owner}/history`;
  }

  private groupParams(group: HistoryGroup): Record<string, string> {
    return group === 'all' ? {} : { group };
  }
}
