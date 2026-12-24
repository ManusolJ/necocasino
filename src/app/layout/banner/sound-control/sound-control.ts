import { NgIcon } from '@ng-icons/core';
import { inject, computed, Component } from '@angular/core';

import { SoundStore } from '@core/services/sound-store';

import { volumeIcon } from '@utils/volume-icon';

import { VolumeSlider } from '../volume-slider/volume-slider';

@Component({
  imports: [NgIcon, VolumeSlider],
  selector: 'app-sound-control',
  host: { class: 'group items-center' },
  templateUrl: './sound-control.html',
})
export class SoundControl {
  private readonly soundStore = inject(SoundStore);

  protected readonly muted = this.soundStore.muted;

  protected readonly icon = computed(() => volumeIcon(this.soundStore.level()));

  protected toggle(): void {
    this.soundStore.toggle();
  }
}
