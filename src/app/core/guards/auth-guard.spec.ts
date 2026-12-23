import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ME_URL } from '@core/services/session-store';

import { authGuard } from './auth-guard';

describe('authGuard', () => {
  let router: Router;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'auth', children: [] },
          { path: 'home', canActivate: [authGuard], children: [] },
        ]),
      ],
    });

    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
  });

  function askedWho(): Promise<TestRequest> {
    return vi.waitFor(() => http.expectOne(ME_URL));
  }

  it('should send a visitor without a session to the login page', async () => {
    const navigation = router.navigateByUrl('/home');
    (await askedWho()).flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;

    expect(router.url).toBe('/auth');
  });

  it('should let the page show its own errors when the API is down', async () => {
    const navigation = router.navigateByUrl('/home');
    (await askedWho()).error(new ProgressEvent('error'));
    await navigation;

    expect(router.url).toBe('/home');
  });

  it('should ask who the player is only once', async () => {
    const navigation = router.navigateByUrl('/home');
    (await askedWho()).flush({ user: {}, guild: {} });
    await navigation;
    await router.navigateByUrl('/auth');
    await router.navigateByUrl('/home');

    expect(router.url).toBe('/home');
    http.verify();
  });
});
