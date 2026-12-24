import { TestBed } from '@angular/core/testing';

import { ThemeStore } from './theme-store';

const STORAGE_KEY = 'necocasino-theme';

describe('ThemeStore', () => {
  const root = document.documentElement;

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    delete root.dataset['theme'];
  });

  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    ['sepia', 'dark'],
  ])('should, with %s stored, start in %s', (stored, theme) => {
    localStorage.setItem(STORAGE_KEY, stored);

    expect(TestBed.inject(ThemeStore).theme()).toBe(theme);
    expect(root.dataset['theme']).toBe(theme);
  });

  it('should change the page and remember it', () => {
    const store = TestBed.inject(ThemeStore);

    store.toggle();

    expect(store.isLight()).toBe(true);
    expect(root.dataset['theme']).toBe('light');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');
  });

  it('should still change where nothing can be stored', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const store = TestBed.inject(ThemeStore);

    store.toggle();

    expect(store.theme()).toBe('light');
  });
});
