import { httpResource } from '@angular/common/http';
import { inject, Service, computed } from '@angular/core';

import { environment } from '@env/environment';

import { SessionStore } from '@core/services/session-store';

import type { Wallet } from '@models/wallet';

@Service()
export class WalletStore {
  private readonly sessionStore = inject(SessionStore);

  private readonly wallet = httpResource<Wallet>(() =>
    this.sessionStore.me() ? `${environment.apiUrl}/api/wallet` : undefined,
  );

  readonly chips = computed(() => (this.wallet.hasValue() ? this.wallet.value().chips : null));
}
