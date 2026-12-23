import type { HttpResourceRef } from '@angular/common/http';

import { Service } from '@angular/core';
import { httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import type { GameList } from '@models/game-list';
import type { GameQuery } from '@models/game-query';
import type { GameDetail } from '@models/game-detail';
import type { GameSummary } from '@models/game-summary';
import type { PlayerManifest } from '@models/player-manifest';

import { gameQueryParams } from '@utils/game-query-params';

@Service()
export class GameCatalog {
  list(query: () => GameQuery): HttpResourceRef<GameList | undefined> {
    let requestedAt = 0;

    return httpResource<GameList>(
      () => {
        requestedAt = performance.now();

        return { url: `${environment.apiUrl}/api/games`, params: gameQueryParams(query()) };
      },
      {
        parse: (answer) => {
          const { games } = answer as { games: GameSummary[] };

          return { games: games.map((game) => ({ ...game, requestedAt })) };
        },
      },
    );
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
}
