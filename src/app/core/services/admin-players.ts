import type { Observable } from 'rxjs';
import type { HttpResourceRef } from '@angular/common/http';

import { inject, Service } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import type { Adjustment } from '@models/adjustment';
import type { AdminPlayer } from '@models/admin-player';
import type { PlayerQuery } from '@models/player-query';
import type { AdminPlayerList } from '@models/admin-player-list';

import { playerQueryParams } from '@utils/player-query-params';

const ADMIN_PLAYERS_URL = `${environment.apiUrl}/api/admin/players`;

const MOST_LISTED = 50;

@Service()
export class AdminPlayers {
  private readonly http = inject(HttpClient);

  list(query: () => PlayerQuery): HttpResourceRef<AdminPlayerList | undefined> {
    return httpResource<AdminPlayerList>(() => ({
      url: ADMIN_PLAYERS_URL,
      params: { ...playerQueryParams(query()), limit: MOST_LISTED },
    }));
  }

  find(id: () => string): HttpResourceRef<AdminPlayer | undefined> {
    return httpResource<AdminPlayer>(() => this.urlOf(id()));
  }

  adjust(id: string, key: string, adjustment: Adjustment): Observable<AdminPlayer> {
    return this.http.post<AdminPlayer>(`${this.urlOf(id)}/adjustments`, adjustment, {
      headers: { 'Idempotency-Key': key },
    });
  }

  block(id: string, reason: string): Observable<AdminPlayer> {
    return this.http.put<AdminPlayer>(`${this.urlOf(id)}/block`, { reason });
  }

  unblock(id: string, reason: string): Observable<AdminPlayer> {
    return this.http.delete<AdminPlayer>(`${this.urlOf(id)}/block`, { body: { reason } });
  }

  private urlOf(id: string): string {
    return `${ADMIN_PLAYERS_URL}/${encodeURIComponent(id)}`;
  }
}
