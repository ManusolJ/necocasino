import { inject, Component } from '@angular/core';

import { SoundStore } from '@core/services/sound-store';

@Component({
  imports: [],
  selector: 'app-volume-slider',
  host: { class: 'flex' },
  templateUrl: './volume-slider.html',
})
export class VolumeSlider {
  private readonly soundStore = inject(SoundStore);

  protected readonly level = this.soundStore.level;

  protected preview(level: number): void {
    this.soundStore.preview(level);
  }

  protected keep(level: number): void {
    this.soundStore.keep(level);
  }
}
