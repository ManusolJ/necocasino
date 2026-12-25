import { inject, Service } from '@angular/core';

import { SoundStore } from '@core/services/sound-store';

import type { FarmSound } from '@models/farm-sound';

import { pickRandom } from '@utils/pick-random';

const VOICES = [1, 2, 3, 4, 5, 6, 7, 8].map((voice) => `voice-${voice}`);

const SPOKEN: readonly FarmSound[] = ['voice', 'burunyuu', 'good-boy', 'cheese', 'falling-apart'];

@Service()
export class FarmSounds {
  private readonly soundStore = inject(SoundStore);

  private speaking: HTMLAudioElement | null = null;

  play(sound: FarmSound): void {
    if (this.soundStore.muted()) {
      return;
    }

    const name = sound === 'voice' ? pickRandom(VOICES) : sound;
    const audio = new Audio(`/farm/${name}.mp3`);
    audio.volume = this.soundStore.level() / 100;

    if (SPOKEN.includes(sound)) {
      this.hush();
      this.speaking = audio;
    }

    audio.play().catch(() => {});
  }

  hush(): void {
    this.speaking?.pause();
    this.speaking = null;
  }
}
