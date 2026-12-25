import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { FarmStore } from './farm-store';
import { WalletStore } from './wallet-store';
import { ME_URL, SessionStore } from './session-store';

const FARM_URL = `${environment.apiUrl}/api/farm`;
const WALLET_URL = `${environment.apiUrl}/api/wallet`;

const EARLY = '2026-12-25T10:00:00Z';
const LATE = '2026-12-25T11:00:00Z';

describe('FarmStore', () => {
  let store: FarmStore;
  let http: HttpTestingController;
  let walletStore: WalletStore;
  let sessionStore: SessionStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'auth', children: [] }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(FarmStore);
    walletStore = TestBed.inject(WalletStore);
    sessionStore = TestBed.inject(SessionStore);
    await logIn();
  });

  afterEach(() => vi.useRealTimers());

  async function logIn(): Promise<void> {
    sessionStore.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    TestBed.tick();
    http.expectOne(WALLET_URL).flush({ chips: 10 });
    await readFarm(EARLY);
  }

  async function readFarm(now: string): Promise<void> {
    TestBed.tick();
    http.expectOne(FARM_URL).flush({ now });
    await vi.waitFor(() => expect(store.loading()).toBe(false));
  }

  function expectAction(action: string): TestRequest {
    return http.expectOne(`${FARM_URL}/${action}`);
  }

  function answerTo(now: string, chips = 10, chipsDelta = 0): object {
    return { farm: { now }, chips, chipsDelta, gained: [], doubled: [] };
  }

  it('should send one action at a time, in order', () => {
    store.harvest([1]);
    store.harvest([2]);
    expect(store.busyPlots()).toEqual(new Set([1, 2]));

    const first = expectAction('harvest');
    expect(first.request.body).toEqual({ plots: [1] });
    first.flush(answerTo(LATE));
    expect(store.busyPlots()).toEqual(new Set([2]));

    const second = expectAction('harvest');
    expect(second.request.body).toEqual({ plots: [2] });
    second.flush(answerTo(LATE));
    expect(store.busy()).toBe(false);
  });

  it('should show the farm and the balance an action leaves', () => {
    const answered = vi.fn();

    store.sell({ item: 'pilk', amount: 1 }).subscribe(answered);
    expectAction('sell').flush(answerTo(LATE, 85, 75));

    expect(answered).toHaveBeenCalledOnce();
    expect(store.farm()?.now).toBe(LATE);
    expect(walletStore.chips()).toBe(85);
  });

  it('should not go back to an older farm that arrives late', async () => {
    store.reload();
    TestBed.tick();
    const reading = http.expectOne(FARM_URL);
    store.harvest([1]);
    expectAction('harvest').flush(answerTo(LATE));

    reading.flush({ now: EARLY });
    await vi.waitFor(() => expect(store.loading()).toBe(false));

    expect(store.farm()?.now).toBe(LATE);
  });

  it('should repeat a lost action with the same key', () => {
    vi.useFakeTimers();
    store.visit();
    const lost = expectAction('visit');
    lost.error(new ProgressEvent('error'));
    vi.advanceTimersByTime(1_000);

    const again = expectAction('visit');

    expect(again.request.headers.get('Idempotency-Key')).toBe(
      lost.request.headers.get('Idempotency-Key'),
    );
  });

  it('should report a refusal, read the farm again and go on with the rest', () => {
    const refused = vi.fn();
    store.mix({ item: 'pilk', amount: 1 }).subscribe({ error: refused });
    store.visit();

    expectAction('mix').flush(
      { error: { code: 'not_enough_items' } },
      { status: 409, statusText: 'Conflict' },
    );

    expect(refused).toHaveBeenCalledOnce();
    expectAction('visit');
    TestBed.tick();
    http.expectOne(FARM_URL);
  });

  it('should keep one player out of the farm of another', async () => {
    const answered = vi.fn();
    store.harvest([1]).subscribe(answered);
    const late = expectAction('harvest');
    sessionStore.end();
    await logIn();

    late.flush(answerTo(LATE, 999, 989));

    expect(answered).not.toHaveBeenCalled();
    expect(store.farm()?.now).toBe(EARLY);
    expect(walletStore.chips()).toBe(10);
  });
});
