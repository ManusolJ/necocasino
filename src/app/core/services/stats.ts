import type { HttpResourceRef } from '@angular/common/http';

import { inject, Service } from '@angular/core';
import { httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';

import type { Leaderboard } from '@models/leaderboard';
import type { PlayerStats } from '@models/player-stats';
import type { LeaderboardQuery } from '@models/leaderboard-query';

import { leaderboardQueryParams } from '@utils/leaderboard-query-params';

@Service()
export class Stats {
  private readonly walletStore = inject(WalletStore);
  private readonly sessionStore = inject(SessionStore);

  own(): HttpResourceRef<PlayerStats | undefined> {
    return httpResource<PlayerStats>(() =>
      this.sessionStore.me() && this.walletStore.reads() !== null
        ? `${environment.apiUrl}/api/stats`
        : undefined,
    );
  }

  leaderboard(query: () => LeaderboardQuery): HttpResourceRef<Leaderboard | undefined> {
    return httpResource<Leaderboard>(() => ({
      url: `${environment.apiUrl}/api/leaderboards`,
      params: leaderboardQueryParams(query()),
    }));
  }
}
