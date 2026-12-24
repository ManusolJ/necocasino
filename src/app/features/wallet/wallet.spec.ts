import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { ExchangeStore } from '@core/services/exchange-store';
import { ME_URL, SessionStore } from '@core/services/session-store';

import { Wallet } from './wallet';

const WALLET_URL = `${environment.apiUrl}/api/wallet`;
const HISTORY_URL = `${environment.apiUrl}/api/history`;

const ONE_MINUTE_LEFT = {
  chips: 0,
  points: 0,
  exchange: { cashOut: { limitPoints: 100, usedPoints: 100, resetsAt: '2026-12-23T23:00:00Z' } },
  dailyGift: { giftChips: 1000, belowChips: 1000, claimed: true, resetsAt: '2026-12-23T23:00:00Z' },
};

describe('Wallet', () => {
  let http: HttpTestingController;
  let visibility: DocumentVisibilityState;

  beforeEach(async () => {
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    vi.useFakeTimers({
      now: new Date('2026-12-23T22:59:00Z'),
      toFake: ['Date', 'setTimeout', 'clearTimeout'],
    });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: { name: 'Lobotomites' } });
    TestBed.createComponent(Wallet);
    await readWallet();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function answer(respond: (request: TestRequest) => void): Promise<void> {
    TestBed.tick();
    respond(http.expectOne(WALLET_URL));
    await Promise.resolve();
    TestBed.tick();
  }

  function readWallet(): Promise<void> {
    return answer((request) => request.flush(ONE_MINUTE_LEFT));
  }

  function pass(seconds: number): void {
    vi.advanceTimersByTime(seconds * 1000);
    TestBed.tick();
  }

  it('should read the wallet again when the page is opened again', async () => {
    TestBed.createComponent(Wallet);

    await readWallet();
  });

  it('should read the wallet again when the player comes back to the tab', async () => {
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.tick();
    http.expectNone(WALLET_URL);

    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await readWallet();
  });

  it('should keep asking after the limit resets until the API says so too', async () => {
    pass(59);
    http.expectNone(WALLET_URL);

    pass(1);
    await readWallet();
    pass(29);
    http.expectNone(WALLET_URL);

    pass(1);
    await answer((request) => request.error(new ProgressEvent('error')));
    pass(30);
    http.expectOne(WALLET_URL);
  });

  it('should read the movements again after an exchange', async () => {
    TestBed.tick();
    http.expectOne(HISTORY_URL).flush({ entries: [], nextBefore: null });
    await Promise.resolve();

    TestBed.inject(ExchangeStore).send('buy', 1);
    http.expectOne(`${WALLET_URL}/buy`).error(new ProgressEvent('error'));
    TestBed.tick();

    http.expectOne(HISTORY_URL);
  });
});
