import type { NavigationError } from '@angular/router';

import { Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { signal, DOCUMENT } from '@angular/core';

import { NavigationStore } from './navigation-store';

const MISSING = new TypeError('Failed to fetch dynamically imported module: /chunk-a.js');

describe('NavigationStore', () => {
  const assign = vi.fn();
  const arrived = signal<object | null>(null);
  let store: NavigationStore;

  beforeEach(() => {
    assign.mockClear();
    arrived.set(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: DOCUMENT, useValue: { location: { assign } } },
        { provide: Router, useValue: { lastSuccessfulNavigation: arrived } },
      ],
    });
    store = TestBed.inject(NavigationStore);
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  function fail(error: unknown, url = '/wallet'): void {
    store.recover({ url, error } as NavigationError);
  }

  it('should load the page again once when a deploy took its code away', () => {
    fail(MISSING);
    expect(assign).toHaveBeenCalledExactlyOnceWith('/wallet');
    expect(store.failedUrl()).toBeNull();

    fail(MISSING);
    expect(assign).toHaveBeenCalledTimes(1);
    expect(store.failedUrl()).toBe('/wallet');
  });

  it.each([
    'error loading dynamically imported module: /chunk-a.js',
    'Importing a module script failed.',
    "'text/html' is not a valid JavaScript MIME type.",
  ])('should know a missing file in every browser: %s', (message) => {
    fail(new TypeError(message));

    expect(assign).toHaveBeenCalled();
  });

  it('should not load the page again for any other error', () => {
    fail(new Error('boom'));

    expect(assign).not.toHaveBeenCalled();
    expect(store.failedUrl()).toBe('/wallet');
  });

  it('should not swap the page for the error of the browser without a connection', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    fail(MISSING);

    expect(assign).not.toHaveBeenCalled();
    expect(store.failedUrl()).toBe('/wallet');
  });

  it('should be starting until a page opens or fails, and forget a failure once one opens', () => {
    expect(store.starting()).toBe(true);

    fail(new Error('boom'));
    expect(store.starting()).toBe(false);

    arrived.set({});
    expect(store.starting()).toBe(false);
    expect(store.failedUrl()).toBeNull();
  });
});
