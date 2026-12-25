import { input, output, computed, Component } from '@angular/core';

import type { FarmItem } from '@models/farm-item';
import type { FarmPlot } from '@models/farm-plot';

import { FARM_ITEM_NAMES } from '@constants/farm-item-names';

import { formatWait } from '@utils/format-wait';

@Component({
  imports: [],
  selector: 'app-plot',
  host: { class: 'flex' },
  templateUrl: './plot.html',
})
export class Plot {
  readonly plot = input.required<FarmPlot>();

  readonly seed = input.required<FarmItem>();

  readonly now = input.required<number>();

  readonly busy = input(false);

  readonly planted = output();

  readonly harvested = output();

  private readonly remainingMs = computed(() => {
    const { readyAt } = this.plot();

    return readyAt ? Date.parse(readyAt) - this.now() : 0;
  });

  protected readonly ready = computed(() => this.plot().crop !== null && this.remainingMs() <= 0);

  protected readonly wait = computed(() => formatWait(this.remainingMs()));

  protected readonly grown = computed(() => {
    const { readyAt, plantedAt } = this.plot();

    if (!readyAt || !plantedAt) {
      return 0;
    }

    const total = Date.parse(readyAt) - Date.parse(plantedAt);

    return Math.min(1, Math.max(0, 1 - this.remainingMs() / total));
  });

  protected readonly label = computed(() => {
    const { crop, plot } = this.plot();

    if (!crop) {
      return `Parcela ${plot}, vacía. Plantar ${FARM_ITEM_NAMES[this.seed()]}`;
    }

    return this.ready()
      ? `Parcela ${plot}. Cosechar ${FARM_ITEM_NAMES[crop]}`
      : `Parcela ${plot}, ${FARM_ITEM_NAMES[crop]}. Falta ${this.wait()}`;
  });

  protected press(): void {
    if (this.busy()) {
      return;
    }

    if (this.plot().crop === null) {
      this.planted.emit();
    } else if (this.ready()) {
      this.harvested.emit();
    }
  }
}
