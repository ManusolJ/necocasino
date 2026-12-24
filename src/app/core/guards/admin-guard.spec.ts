import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ME_URL } from '@core/services/session-store';

import { authGuard } from './auth-guard';
import { adminGuard } from './admin-guard';

describe('adminGuard', () => {
  it.each([
    [true, '/admin'],
    [false, '/home'],
  ])('should, when admin is %s, lead to %s', async (admin, url) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: '',
            canActivate: [authGuard],
            children: [
              { path: 'home', children: [] },
              { path: 'admin', canActivate: [adminGuard], children: [] },
            ],
          },
        ]),
      ],
    });

    const router = TestBed.inject(Router);
    const navigation = router.navigateByUrl('/admin');
    const http = TestBed.inject(HttpTestingController);
    (await vi.waitFor(() => http.expectOne(ME_URL))).flush({ user: {}, guild: {}, admin });
    await navigation;

    expect(router.url).toBe(url);
  });
});
