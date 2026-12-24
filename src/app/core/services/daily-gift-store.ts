import { HttpClient } from '@angular/common/http';
import { inject, signal, Service, untracked, linkedSignal } from '@angular/core';

import { environment } from '@env/environment';

import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';

import type { Me } from '@models/me';
import type { DailyGiftState } from '@models/daily-gift-state';
import type { ExchangeResponse } from '@models/exchange-response';

import { isRefusal } from '@utils/is-refusal';
import { apiErrorCode } from '@utils/api-error-code';

const GIFT_URL = `${environment.apiUrl}/api/wallet/daily-gift`;

const UNKNOWN_CODE = 'unexpected';

const IDLE: DailyGiftState = { sending: false, lost: false, receipt: null, refusal: null };

@Service()
export class DailyGiftStore {
  private readonly http = inject(HttpClient);
  private readonly walletStore = inject(WalletStore);
  private readonly sessionStore = inject(SessionStore);

  private readonly current = linkedSignal<Me | null, DailyGiftState>({
    source: this.sessionStore.me,
    computation: () => IDLE,
  });

  private readonly ended = signal(0);

  readonly state = this.current.asReadonly();

  readonly endedCount = this.ended.asReadonly();

  claim(): void {
    const me = untracked(this.sessionStore.me);

    if (untracked(this.state).sending) {
      return;
    }

    this.current.set({ ...IDLE, sending: true });

    this.http
      .post<ExchangeResponse>(GIFT_URL, null, {
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      })
      .subscribe({
        next: ({ wallet, entry }) => {
          if (this.belongsTo(me)) {
            this.walletStore.show(wallet);
            this.end({ receipt: entry });
          }
        },
        error: (error: unknown) => {
          if (this.belongsTo(me)) {
            this.end(
              isRefusal(error) ? { refusal: apiErrorCode(error) ?? UNKNOWN_CODE } : { lost: true },
            );
          }
        },
      });
  }

  dismissFailure(): void {
    this.current.update((state) => ({ ...state, lost: false, refusal: null }));
  }

  acknowledge(): void {
    this.current.update((state) => ({ ...IDLE, sending: state.sending }));
  }

  private belongsTo(me: Me | null): boolean {
    return untracked(this.sessionStore.me) === me;
  }

  private end(outcome: Partial<DailyGiftState>): void {
    this.current.set({ ...IDLE, ...outcome });
    this.ended.update((count) => count + 1);
    this.walletStore.reload();
  }
}
