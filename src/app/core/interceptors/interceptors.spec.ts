import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { HttpClient, withInterceptors, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { ME_URL, SessionStore } from '@core/services/session-store';

import { apiInterceptor } from './api-interceptor';
import { csrfInterceptor } from './csrf-interceptor';
import { sessionInterceptor } from './session-interceptor';

const BUY_URL = `${environment.apiUrl}/api/wallet/buy`;
const CSRF_URL = `${environment.apiUrl}/api/csrf`;
const LOG_OUT_URL = `${environment.apiUrl}/logout`;

const FORBIDDEN = { status: 403, statusText: 'Forbidden' };
const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };

describe('API interceptors', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'auth', children: [] },
          { path: 'home', children: [] },
        ]),
        provideHttpClient(withInterceptors([apiInterceptor, csrfInterceptor, sessionInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function answerToken(token: string): void {
    http.expectOne(CSRF_URL).flush({ headerName: 'X-CSRF-TOKEN', token });
  }

  it('should send the session cookie to the API and to nobody else', () => {
    client.get(`${environment.gamesUrl}/player/current.json`).subscribe();
    client.get(`${environment.apiUrl}/api/wallet`).subscribe();

    const elsewhere = http.expectOne(`${environment.gamesUrl}/player/current.json`);
    const api = http.expectOne(`${environment.apiUrl}/api/wallet`);

    expect(elsewhere.request.withCredentials).toBe(false);
    expect(api.request.withCredentials).toBe(true);
  });

  it('should read the token once and send it with every write', () => {
    client.post(BUY_URL, null).subscribe();
    answerToken('one');
    client.post(BUY_URL, null).subscribe();

    const writes = http.match(BUY_URL);

    expect(writes.map((write) => write.request.headers.get('X-CSRF-TOKEN'))).toEqual([
      'one',
      'one',
    ]);
  });

  it('should repeat a write once with a new token when the old one is refused', () => {
    const headers = { 'Idempotency-Key': 'key' };
    let code = '';

    client.post(BUY_URL, null, { headers }).subscribe({
      error: (error) => (code = error.error.error.code),
    });
    answerToken('old');
    http.expectOne(BUY_URL).flush({ error: { code: 'csrf_invalid' } }, FORBIDDEN);
    answerToken('new');

    const repeated = http.expectOne(BUY_URL);
    expect(repeated.request.headers.get('X-CSRF-TOKEN')).toBe('new');
    expect(repeated.request.headers.get('Idempotency-Key')).toBe('key');

    repeated.flush({ error: { code: 'csrf_invalid' } }, FORBIDDEN);
    expect(code).toBe('csrf_invalid');
  });

  it('should not repeat a write refused for another reason', () => {
    client.post(BUY_URL, null).subscribe({ error: () => {} });
    answerToken('one');

    http.expectOne(BUY_URL).flush({ error: { code: 'excluded' } }, FORBIDDEN);
  });

  it('should end the session when the API no longer knows it', async () => {
    const router = TestBed.inject(Router);
    const session = TestBed.inject(SessionStore);
    session.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });

    client.get(`${environment.apiUrl}/api/wallet`).subscribe({ error: () => {} });
    http.expectOne(`${environment.apiUrl}/api/wallet`).flush(null, UNAUTHORIZED);

    expect(session.me()).toBeNull();
    await vi.waitFor(() => expect(router.url).toBe('/auth'));
  });

  it('should ask for a new token after logging out', () => {
    const session = TestBed.inject(SessionStore);

    session.logOut().subscribe();
    answerToken('one');
    http.expectOne(LOG_OUT_URL).flush(null, { status: 204, statusText: 'No Content' });
    client.post(BUY_URL, null).subscribe();

    answerToken('two');
    http.expectOne(BUY_URL);
  });
});
