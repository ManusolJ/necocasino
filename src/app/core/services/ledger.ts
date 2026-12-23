import type { Observable } from 'rxjs';
import type { HttpResourceRef } from '@angular/common/http';

import { inject, Service } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import type { HistoryPage } from '@models/history-page';
import type { HistoryGroup } from '@models/history-group';

const HISTORY_URL = `${environment.apiUrl}/api/history`;

@Service()
export class Ledger {
  private readonly http = inject(HttpClient);

  latest(group: () => HistoryGroup): HttpResourceRef<HistoryPage | undefined> {
    return httpResource<HistoryPage>(() => ({
      url: HISTORY_URL,
      params: this.groupParams(group()),
    }));
  }

  older(group: HistoryGroup, before: number): Observable<HistoryPage> {
    return this.http.get<HistoryPage>(HISTORY_URL, {
      params: { ...this.groupParams(group), before },
    });
  }

  private groupParams(group: HistoryGroup): Record<string, string> {
    return group === 'all' ? {} : { group };
  }
}
