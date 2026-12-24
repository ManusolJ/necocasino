import type { Observable } from 'rxjs';
import type { HttpResourceRef } from '@angular/common/http';

import { inject, Service } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import type { AdminGame } from '@models/admin-game';
import type { GameDraft } from '@models/game-draft';
import type { AdminGameList } from '@models/admin-game-list';

const ADMIN_GAMES_URL = `${environment.apiUrl}/api/admin/games`;

@Service()
export class AdminCatalog {
  private readonly http = inject(HttpClient);

  list(): HttpResourceRef<AdminGameList | undefined> {
    return httpResource<AdminGameList>(() => ADMIN_GAMES_URL);
  }

  save(kind: string, draft: GameDraft): Observable<AdminGame> {
    return this.http.put<AdminGame>(`${ADMIN_GAMES_URL}/${encodeURIComponent(kind)}`, draft);
  }
}
