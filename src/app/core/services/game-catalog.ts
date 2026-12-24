import type { HttpResourceRef } from '@angular/common/http';

import { httpResource } from '@angular/common/http';
import { inject, Service, untracked, linkedSignal } from '@angular/core';

import { environment } from '@env/environment';

import { SessionStore } from '@core/services/session-store';

import type { Me } from '@models/me';
import type { GameList } from '@models/game-list';
import type { GameQuery } from '@models/game-query';
import type { GameDetail } from '@models/game-detail';
import type { ListedGame } from '@models/listed-game';
import type { GameSummary } from '@models/game-summary';
import type { PlayerManifest } from '@models/player-manifest';

import { gameQueryParams } from '@utils/game-query-params';

const LISTS_KEPT = 20;

@Service()
export class GameCatalog {
  private readonly sessionStore = inject(SessionStore);

  private readonly answers = linkedSignal<Me | null, Map<string, ListedGame[]>>({
    source: this.sessionStore.me,
    computation: () => new Map(),
  });

  list(query: () => GameQuery): HttpResourceRef<GameList | undefined> {
    let key = '';
    let requestedAt = 0;

    return httpResource<GameList>(
      () => {
        const params = gameQueryParams(query());
        key = this.keyOf(params);
        requestedAt = performance.now();

        return { url: `${environment.apiUrl}/api/games`, params };
      },
      {
        parse: (answer) => {
          const { games } = answer as { games: GameSummary[] };
          const listed = games.map((game) => ({ ...game, requestedAt }));
          this.remember(key, listed);

          return { games: listed };
        },
      },
    );
  }

  lastKnown(query: GameQuery): ListedGame[] | null {
    return untracked(this.answers).get(this.keyOf(gameQueryParams(query))) ?? null;
  }

  detail(kind: () => string): HttpResourceRef<GameDetail | undefined> {
    return httpResource<GameDetail>(
      () => `${environment.apiUrl}/api/games/${encodeURIComponent(kind())}`,
    );
  }

  player(): HttpResourceRef<PlayerManifest | undefined> {
    return httpResource<PlayerManifest>(() =>
      environment.playerUrl ? undefined : `${environment.gamesUrl}/player/current.json`,
    );
  }

  private keyOf(params: Record<string, string>): string {
    return new URLSearchParams(params).toString();
  }

  private remember(key: string, games: ListedGame[]): void {
    const answers = untracked(this.answers);
    answers.delete(key);
    answers.set(key, games);

    if (answers.size > LISTS_KEPT) {
      const [oldest] = answers.keys();
      answers.delete(oldest);
    }
  }
}
