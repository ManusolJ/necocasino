import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import type { ActMessage } from '@models/act-message';
import type { OpenMessage } from '@models/open-message';

import { RoundClient } from './round-client';

const ROUNDS_URL = `${environment.apiUrl}/api/games/dice/rounds`;

const OPEN: OpenMessage = { type: 'open', requestId: 'a-1', entryChips: 100, input: { over: 50 } };
const ACT: ActMessage = {
  type: 'act',
  requestId: 'a-2',
  roundId: 7,
  seq: 1,
  action: 'stand',
  input: {},
};

describe('RoundClient', () => {
  let client: RoundClient;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    client = TestBed.inject(RoundClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.useRealTimers());

  it('should send only what the API asks for', () => {
    client.open('dice', 'key-1', OPEN).subscribe();
    client.act('key-2', ACT).subscribe();

    const { request: opened } = http.expectOne(ROUNDS_URL);
    const { request: acted } = http.expectOne(`${environment.apiUrl}/api/rounds/7/actions`);

    expect(opened.body).toEqual({ entryChips: 100, input: { over: 50 } });
    expect(opened.headers.get('Idempotency-Key')).toBe('key-1');
    expect(acted.body).toEqual({ seq: 1, action: 'stand', input: {} });
    expect(acted.headers.get('Idempotency-Key')).toBe('key-2');
  });

  it('should give up after asking twice more, a second apart', () => {
    const failed = vi.fn();
    client.open('dice', 'key', OPEN).subscribe({ error: failed });

    http.expectOne(ROUNDS_URL).error(new ProgressEvent('error'));
    vi.advanceTimersByTime(999);
    http.expectNone(ROUNDS_URL);
    vi.advanceTimersByTime(1);
    http.expectOne(ROUNDS_URL).error(new ProgressEvent('error'));
    vi.advanceTimersByTime(1_000);
    expect(failed).not.toHaveBeenCalled();
    http.expectOne(ROUNDS_URL).error(new ProgressEvent('error'));

    expect(failed).toHaveBeenCalledOnce();
  });

  it('should not repeat what the API refused', () => {
    const failed = vi.fn();
    client.open('dice', 'key', OPEN).subscribe({ error: failed });

    http.expectOne(ROUNDS_URL).flush(null, { status: 409, statusText: 'Conflict' });

    expect(failed).toHaveBeenCalledOnce();
  });
});
