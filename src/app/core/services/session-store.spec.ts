import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ME_URL, SessionStore } from './session-store';

describe('SessionStore', () => {
  let store: SessionStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    store = TestBed.inject(SessionStore);
    http = TestBed.inject(HttpTestingController);
  });

  it('should ask once for everyone waiting, and again afterwards', () => {
    const answers: unknown[] = [];
    store.load().subscribe((me) => answers.push(me));
    store.load().subscribe((me) => answers.push(me));

    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    expect(answers).toHaveLength(2);
    expect(answers[0]).toBe(answers[1]);

    store.load().subscribe();
    http.expectOne(ME_URL);
  });

  it('should ask again after a failure', () => {
    store.load().subscribe({ error: () => {} });
    http.expectOne(ME_URL).error(new ProgressEvent('error'));

    store.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });

    expect(store.me()).not.toBeNull();
  });
});
