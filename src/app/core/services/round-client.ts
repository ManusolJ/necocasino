import type { Observable } from 'rxjs';
import type { HttpResourceRef } from '@angular/common/http';

import { inject, Service } from '@angular/core';
import { retry, timer, throwError } from 'rxjs';
import { HttpClient, httpResource } from '@angular/common/http';

import { environment } from '@env/environment';

import type { OpenRound } from '@models/open-round';
import type { ActMessage } from '@models/act-message';
import type { OpenMessage } from '@models/open-message';
import type { RoundResponse } from '@models/round-response';

import { isRefusal } from '@utils/is-refusal';

const RETRIES = 2;
const RETRY_PAUSE_MS = 1_000;

@Service()
export class RoundClient {
  private readonly http = inject(HttpClient);

  findOpen(kind: () => string): HttpResourceRef<OpenRound | undefined> {
    return httpResource<OpenRound>(
      () => `${environment.apiUrl}/api/games/${encodeURIComponent(kind())}/rounds/open`,
    );
  }

  open(kind: string, key: string, message: OpenMessage): Observable<RoundResponse> {
    const { input, entryChips } = message;

    return this.send(`/api/games/${encodeURIComponent(kind)}/rounds`, key, { entryChips, input });
  }

  act(key: string, message: ActMessage): Observable<RoundResponse> {
    const { seq, input, action, roundId } = message;

    return this.send(`/api/rounds/${roundId}/actions`, key, { seq, action, input });
  }

  private send(path: string, key: string, body: unknown): Observable<RoundResponse> {
    return this.http
      .post<RoundResponse>(`${environment.apiUrl}${path}`, body, {
        headers: { 'Idempotency-Key': key },
      })
      .pipe(
        retry({
          count: RETRIES,
          delay: (error) => (isRefusal(error) ? throwError(() => error) : timer(RETRY_PAUSE_MS)),
        }),
      );
  }
}
