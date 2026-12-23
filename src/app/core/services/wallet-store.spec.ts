import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { WalletStore } from './wallet-store';
import { ME_URL, SessionStore } from './session-store';

const WALLET_URL = `${environment.apiUrl}/api/wallet`;

describe('WalletStore', () => {
  let http: HttpTestingController;
  let walletStore: WalletStore;
  let sessionStore: SessionStore;

  beforeEach(() => {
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
  });

  async function logIn(chips: number): Promise<void> {
    sessionStore.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    TestBed.tick();
    http.expectOne(WALLET_URL).flush({ chips });
    await vi.waitFor(() => expect(walletStore.chips()).toBe(chips));
  }

  it('should never show a player the balance of the one before', async () => {
    await logIn(5000);

    sessionStore.end();
    TestBed.tick();
    expect(walletStore.chips()).toBeNull();

    await logIn(70);
  });
});
