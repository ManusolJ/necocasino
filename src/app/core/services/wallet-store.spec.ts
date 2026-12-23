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

  async function readWallet(chips: number): Promise<void> {
    TestBed.tick();
    http.expectOne(WALLET_URL).flush({ chips });
    await vi.waitFor(() => expect(walletStore.chips()).toBe(chips));
  }

  async function logIn(chips: number): Promise<void> {
    sessionStore.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    await readWallet(chips);
  }

  it('should never show a player the balance of the one before', async () => {
    await logIn(5000);

    sessionStore.end();
    TestBed.tick();
    expect(walletStore.chips()).toBeNull();

    await logIn(70);
  });

  it('should find out who the player is first when the session never loaded', () => {
    walletStore.reload();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    TestBed.tick();

    http.expectOne(WALLET_URL);
  });

  it('should keep the last balance when reading it again fails', async () => {
    await logIn(5000);

    walletStore.reload();
    TestBed.tick();
    http.expectOne(WALLET_URL).error(new ProgressEvent('error'));
    await vi.waitFor(() => expect(walletStore.loading()).toBe(false));

    expect(walletStore.chips()).toBe(5000);
  });

  it('should not settle for a read that started before the change', async () => {
    await logIn(5000);

    walletStore.reload();
    TestBed.tick();
    const old = http.expectOne(WALLET_URL);
    walletStore.reload();
    TestBed.tick();

    expect(old.cancelled).toBe(true);
    await readWallet(4000);
  });
});
