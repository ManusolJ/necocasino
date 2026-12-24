import { signal, Service, computed } from '@angular/core';

import type { Sound } from '@models/sound';

const STORAGE_KEY = 'necocasino-sound';

const LOUDEST = 100;

@Service()
export class SoundStore {
  private readonly current = signal<Sound>(this.readStored());

  readonly level = computed(() => this.current().level);

  readonly muted = computed(() => this.level() === 0);

  toggle(): void {
    this.current.update(({ level, audible }) =>
      level === 0 ? { level: audible, audible } : { level: 0, audible: level },
    );
    this.store();
  }

  preview(level: number): void {
    this.current.update((sound) => ({ ...sound, level }));
  }

  keep(level: number): void {
    this.current.update(({ audible }) => ({ level, audible: level || audible }));
    this.store();
  }

  private store(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.current()));
    } catch {}
  }

  private readStored(): Sound {
    try {
      const { level, audible } = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '');

      if (isLevel(level) && isLevel(audible) && audible > 0) {
        return { level, audible };
      }
    } catch {}

    return { level: LOUDEST, audible: LOUDEST };
  }
}

function isLevel(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= LOUDEST;
}
