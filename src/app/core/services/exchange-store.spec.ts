import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import type { ExchangeKind } from '@models/exchange-kind';

import { WalletStore } from './wallet-store';
import { ExchangeStore } from './exchange-store';
import { ME_URL, SessionStore } from './session-store';

const WALLET_URL = `${environment.apiUrl}/api/wallet`;

const URLS: Record<ExchangeKind, string> = {
  buy: `${WALLET_URL}/buy`,
  cash_out: `${WALLET_URL}/cash-out`,
};

describe('ExchangeStore', () => {
  let http: HttpTestingController;
  let walletStore: WalletStore;
  let sessionStore: SessionStore;
  let exchangeStore: ExchangeStore;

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
    exchangeStore = TestBed.inject(ExchangeStore);
    await logIn(3000);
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

  function send(points: number, kind: ExchangeKind = 'buy'): TestRequest {
    exchangeStore.send(kind, points);

    return http.expectOne(URLS[kind]);
  }

  function confirm(request: TestRequest, chips = 0): void {
    request.flush({ wallet: { chips }, entry: { chipsDelta: chips } });
  }

  function lose(request: TestRequest): void {
    request.error(new ProgressEvent('error'));
  }

  function refuse(request: TestRequest, status: number, code: string): void {
    request.flush({ error: { code } }, { status, statusText: code });
  }

  function keyOf({ request }: TestRequest): string | null {
    return request.headers.get('Idempotency-Key');
  }

  it('should send one exchange at a time in each direction', () => {
    const bought = send(10);
    exchangeStore.send('buy', 10);
    http.expectNone(URLS.buy);

    expect(keyOf(send(10, 'cash_out'))).not.toBe(keyOf(bought));
  });

  it('should repeat a lost exchange with its key, whatever was tried since', () => {
    const lost = send(10);
    lose(lost);
    lose(send(11));
    refuse(send(12), 429, 'rate_limited');

    const repeated = send(10);
    expect(keyOf(repeated)).toBe(keyOf(lost));
    refuse(repeated, 429, 'rate_limited');

    expect(keyOf(send(10))).toBe(keyOf(lost));
  });

  it.each(['excluded', 'insufficient_points', 'no_bot_account'])(
    'should forget a lost exchange once the API answers %s',
    (code) => {
      const lost = send(10);
      lose(lost);

      refuse(send(10), 409, code);

      expect(exchangeStore.state('buy').lost).toEqual([]);
      expect(keyOf(send(10))).not.toBe(keyOf(lost));
    },
  );

  it('should start afresh once an exchange is confirmed', () => {
    lose(send(10));
    const confirmed = send(11);
    confirm(confirmed);

    expect(exchangeStore.state('buy').lost).toEqual([]);
    expect(keyOf(send(11))).not.toBe(keyOf(confirmed));
  });

  it('should show the new balance and correct it if the answer was an old one', async () => {
    confirm(send(50), 8000);
    expect(walletStore.chips()).toBe(8000);

    await readWallet(5000);
  });

  it('should read the wallet after a lost exchange, which may have happened', async () => {
    lose(send(50));

    await readWallet(8000);
  });

  it('should keep one player out of the exchanges of another', async () => {
    const late = send(10);
    sessionStore.end();
    await logIn(70);
    lose(send(20));
    await readWallet(70);

    confirm(late, 999);

    expect(walletStore.chips()).toBe(70);
    expect(exchangeStore.state('buy').receipt).toBeNull();
    expect(exchangeStore.state('buy').lost).toHaveLength(1);

    sessionStore.end();
    expect(exchangeStore.state('buy').lost).toEqual([]);
  });
});
