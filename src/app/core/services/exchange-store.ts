import { HttpClient } from '@angular/common/http';
import { inject, signal, Service, untracked, linkedSignal } from '@angular/core';

import { environment } from '@env/environment';

import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';

import type { Me } from '@models/me';
import type { ExchangeKind } from '@models/exchange-kind';
import type { ExchangeState } from '@models/exchange-state';
import type { ExchangeAttempt } from '@models/exchange-attempt';
import type { ExchangeResponse } from '@models/exchange-response';

import { isRefusal } from '@utils/is-refusal';
import { apiErrorCode } from '@utils/api-error-code';

const URLS: Record<ExchangeKind, string> = {
  buy: `${environment.apiUrl}/api/wallet/buy`,
  cash_out: `${environment.apiUrl}/api/wallet/cash-out`,
};

const CODES_THAT_PROVE_NOTHING_HAPPENED: readonly string[] = [
  'excluded',
  'invalid_amount',
  'insufficient_chips',
  'insufficient_points',
  'cash_out_limit_reached',
  'no_bot_account',
];

const IDLE: ExchangeState = { sending: null, lost: [], receipt: null, refusal: null };

@Service()
export class ExchangeStore {
  private readonly http = inject(HttpClient);
  private readonly walletStore = inject(WalletStore);
  private readonly sessionStore = inject(SessionStore);

  private readonly states = linkedSignal<Me | null, Record<ExchangeKind, ExchangeState>>({
    source: this.sessionStore.me,
    computation: () => ({ buy: IDLE, cash_out: IDLE }),
  });

  private readonly ended = signal(0);

  readonly endedCount = this.ended.asReadonly();

  state(kind: ExchangeKind): ExchangeState {
    return this.states()[kind];
  }

  send(kind: ExchangeKind, points: number): void {
    const me = untracked(this.sessionStore.me);
    const { sending, lost } = untracked(() => this.state(kind));

    if (sending) {
      return;
    }

    const attempt = lost.find((other) => other.points === points) ?? {
      key: crypto.randomUUID(),
      points,
    };

    this.patch(kind, { sending: attempt, receipt: null, refusal: null });

    this.http
      .post<ExchangeResponse>(
        URLS[kind],
        { points },
        { headers: { 'Idempotency-Key': attempt.key } },
      )
      .subscribe({
        next: ({ wallet, entry }) => {
          if (this.belongsTo(me)) {
            this.walletStore.show(wallet);
            this.end(kind, { lost: [], receipt: entry });
          }
        },
        error: (error: unknown) => {
          if (this.belongsTo(me)) {
            this.end(kind, this.afterFailure(error, attempt, lost));
          }
        },
      });
  }

  acknowledge(kind: ExchangeKind): void {
    this.patch(kind, { receipt: null, refusal: null });
  }

  private afterFailure(
    error: unknown,
    attempt: ExchangeAttempt,
    lost: readonly ExchangeAttempt[],
  ): Partial<ExchangeState> {
    const others = lost.filter((other) => other !== attempt);

    if (!isRefusal(error)) {
      return { lost: [...others, attempt] };
    }

    const code = apiErrorCode(error);
    const nothingHappened = CODES_THAT_PROVE_NOTHING_HAPPENED.includes(code ?? '');

    return {
      lost: nothingHappened ? others : lost,
      refusal: { code, points: attempt.points, wallet: untracked(this.walletStore.wallet) },
    };
  }

  private belongsTo(me: Me | null): boolean {
    return untracked(this.sessionStore.me) === me;
  }

  private end(kind: ExchangeKind, changes: Partial<ExchangeState>): void {
    this.patch(kind, { sending: null, ...changes });
    this.ended.update((count) => count + 1);
    this.walletStore.reload();
  }

  private patch(kind: ExchangeKind, changes: Partial<ExchangeState>): void {
    this.states.update((states) => ({ ...states, [kind]: { ...states[kind], ...changes } }));
  }
}
