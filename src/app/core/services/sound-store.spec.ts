import { TestBed } from '@angular/core/testing';

import { SoundStore } from './sound-store';

const STORAGE_KEY = 'necocasino-sound';

describe('SoundStore', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('should go back to the last volume after muting', () => {
    const store = TestBed.inject(SoundStore);
    store.keep(35);

    store.toggle();
    expect(store.muted()).toBe(true);

    store.toggle();
    expect(store.level()).toBe(35);
  });

  it('should go back to the volume it had before the slider was dragged to nothing', () => {
    const store = TestBed.inject(SoundStore);
    store.keep(60);
    [40, 20, 5, 0].forEach((level) => store.preview(level));
    store.keep(0);

    store.toggle();

    expect(store.level()).toBe(60);
  });

  it('should remember the volume, muted or not', () => {
    TestBed.inject(SoundStore).keep(35);
    TestBed.inject(SoundStore).toggle();

    TestBed.resetTestingModule();
    const store = TestBed.inject(SoundStore);
    expect(store.level()).toBe(0);

    store.toggle();
    expect(store.level()).toBe(35);
  });

  it.each([
    ['nothing', '{'],
    ['null', 'null'],
    ['no volume to go back to', '{"level":0,"audible":0}'],
    ['too much', '{"level":500,"audible":500}'],
    ['text', '{"level":"50","audible":"50"}'],
  ])('should start at full volume when what is stored is %s', (_, stored) => {
    localStorage.setItem(STORAGE_KEY, stored);

    expect(TestBed.inject(SoundStore).level()).toBe(100);
  });

  it('should still change where nothing can be stored', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const store = TestBed.inject(SoundStore);

    store.toggle();

    expect(store.muted()).toBe(true);
  });
});
