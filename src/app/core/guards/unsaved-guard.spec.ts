import { TestBed } from '@angular/core/testing';
import { signal, Component } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ME_URL, SessionStore } from '@core/services/session-store';

import type { UnsavedPage } from '@models/unsaved-page';

import { unsavedGuard } from './unsaved-guard';

@Component({ template: '' })
class Page implements UnsavedPage {
  readonly unsaved = signal(true);
}

describe('unsavedGuard', () => {
  let page: Page;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'page', component: Page, canDeactivate: [unsavedGuard] },
          { path: 'auth', children: [] },
        ]),
      ],
    });

    router = TestBed.inject(Router);
    TestBed.inject(SessionStore).load().subscribe();
    TestBed.inject(HttpTestingController).expectOne(ME_URL).flush({ user: {}, guild: {} });
    page = await (await RouterTestingHarness.create()).navigateByUrl('/page', Page);
  });

  afterEach(() => vi.unstubAllGlobals());

  function answer(leave: boolean) {
    const confirm = vi.fn(() => leave);
    vi.stubGlobal('confirm', confirm);

    return confirm;
  }

  it.each([
    [true, '/auth'],
    [false, '/page'],
  ])('should, when the answer to losing the changes is %s, lead to %s', async (leave, url) => {
    answer(leave);

    await router.navigateByUrl('/auth');

    expect(router.url).toBe(url);
  });

  it('should not ask when everything is saved', async () => {
    const confirm = answer(false);
    page.unsaved.set(false);

    await router.navigateByUrl('/auth');

    expect(confirm).not.toHaveBeenCalled();
    expect(router.url).toBe('/auth');
  });

  it('should not hold back a player whose session has ended', async () => {
    const confirm = answer(false);

    TestBed.inject(SessionStore).end();
    await vi.waitFor(() => expect(router.url).toBe('/auth'));

    expect(confirm).not.toHaveBeenCalled();
  });
});
