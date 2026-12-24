import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { WalletStore } from './wallet-store';
import { DailyGiftStore } from './daily-gift-store';
import { ME_URL, SessionStore } from './session-store';

const WALLET_URL = `${environment.apiUrl}/api/wallet`;
const GIFT_URL = `${WALLET_URL}/daily-gift`;

describe('DailyGiftStore', () => {
  let http: HttpTestingController;
  let walletStore: WalletStore;
  let sessionStore: SessionStore;
  let dailyGiftStore: DailyGiftStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'auth', children: [] }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    walletStore = TestBed.inject(WalletStore);
    sessionStore = TestBed.inject(SessionStore);
    dailyGiftStore = TestBed.inject(DailyGiftStore);
    await logIn(0);
  });

  async function logIn(chips: number): Promise<void> {
    sessionStore.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    await readWallet(chips);
  }

  async function readWallet(chips: number): Promise<void> {
    TestBed.tick();
    http.expectOne(WALLET_URL).flush({ chips });
    await vi.waitFor(() => expect(walletStore.chips()).toBe(chips));
  }

  function claim(): TestRequest {
    dailyGiftStore.claim();

    return http.expectOne(GIFT_URL);
  }

  it('should claim a double tap once', () => {
    claim();
    dailyGiftStore.claim();

    http.expectNone(GIFT_URL);
  });

  it('should show the new balance and read it again', async () => {
    claim().flush({ wallet: { chips: 1000 }, entry: { chipsDelta: 1000 } });
    expect(walletStore.chips()).toBe(1000);

    await readWallet(1500);
  });

  it('should read the wallet after a lost answer, which may have given the chips', async () => {
    claim().error(new ProgressEvent('error'));
    expect(dailyGiftStore.state().lost).toBe(true);

    await readWallet(1000);
  });

  it('should keep one player out of the gift of another', async () => {
    const late = claim();
    sessionStore.end();
    await logIn(70);

    late.flush({ wallet: { chips: 1000 }, entry: { chipsDelta: 1000 } });

    expect(walletStore.chips()).toBe(70);
    expect(dailyGiftStore.state().receipt).toBeNull();
  });
});
