import { HttpClient } from '@angular/common/http';
import { inject, Service, untracked, linkedSignal } from '@angular/core';

import { environment } from '@env/environment';

import { SessionStore } from '@core/services/session-store';

import type { Me } from '@models/me';
import type { GameLike } from '@models/game-like';
import type { LikeState } from '@models/like-state';

const UNTOUCHED: LikeState = { sending: false, failed: false, answer: null, answeredAt: 0 };

@Service()
export class LikeStore {
  private readonly http = inject(HttpClient);
  private readonly sessionStore = inject(SessionStore);

  private readonly states = linkedSignal<Me | null, Record<string, LikeState | undefined>>({
    source: this.sessionStore.me,
    computation: () => ({}),
  });

  state(kind: string): LikeState {
    return this.states()[kind] ?? UNTOUCHED;
  }

  setLiked(kind: string, liked: boolean): void {
    if (untracked(() => this.state(kind)).sending) {
      return;
    }

    const me = untracked(this.sessionStore.me);
    const url = `${environment.apiUrl}/api/games/${encodeURIComponent(kind)}/like`;
    const request = liked ? this.http.put<GameLike>(url, null) : this.http.delete<GameLike>(url);

    this.patch(kind, { sending: true, failed: false }, me);

    request.subscribe({
      next: (answer) =>
        this.patch(kind, { sending: false, answer, answeredAt: performance.now() }, me),
      error: () => this.patch(kind, { sending: false, failed: true }, me),
    });
  }

  private patch(kind: string, changes: Partial<LikeState>, me: Me | null): void {
    if (untracked(this.sessionStore.me) !== me) {
      return;
    }

    this.states.update((states) => ({
      ...states,
      [kind]: { ...(states[kind] ?? UNTOUCHED), ...changes },
    }));
  }
}
