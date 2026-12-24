import { httpResource } from '@angular/common/http';
import { inject, signal, Service, computed, linkedSignal } from '@angular/core';

import { environment } from '@env/environment';

import { SessionStore } from '@core/services/session-store';

import type { Me } from '@models/me';
import type { Wallet } from '@models/wallet';

@Service()
export class WalletStore {
  private readonly sessionStore = inject(SessionStore);

  private readonly version = signal(0);

  private readonly paused = signal(false);

  readonly reads = computed(() => (this.paused() ? null : this.version()));

  private readonly resource = httpResource<Wallet>(() =>
    this.sessionStore.me() && this.reads() !== null
      ? `${environment.apiUrl}/api/wallet`
      : undefined,
  );

  private readonly lastKnown = linkedSignal<
    { me: Me | null; answer: Wallet | null },
    Wallet | null
  >({
    source: () => ({
      me: this.sessionStore.me(),
      answer: this.resource.hasValue() ? this.resource.value() : null,
    }),
    computation: ({ me, answer }, previous) =>
      answer ?? (me && previous?.source.me === me ? previous.value : null),
  });

  readonly loading = this.resource.isLoading;

  readonly wallet = this.lastKnown.asReadonly();

  readonly chips = computed(() => this.wallet()?.chips ?? null);

  show(wallet: Wallet): void {
    this.lastKnown.set(wallet);
  }

  showChips(chips: number): void {
    this.lastKnown.update((wallet) => wallet && { ...wallet, chips });
  }

  pause(): void {
    this.paused.set(true);
  }

  resume(): void {
    this.paused.set(false);
  }

  reload(): void {
    if (this.sessionStore.me()) {
      this.version.update((version) => version + 1);
      return;
    }

    this.sessionStore.load().subscribe({ error: () => {} });
  }
}
