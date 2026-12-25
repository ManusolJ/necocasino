import { input, output, computed, Component } from '@angular/core';

import type { FarmStock } from '@models/farm-stock';
import type { ItemOrder } from '@models/item-order';
import type { FarmMarket } from '@models/farm-market';

import { FARM_ITEM_NAMES } from '@constants/farm-item-names';
import { FARM_ITEM_NOTES } from '@constants/farm-item-notes';

import { formatTime } from '@utils/format-moment';

import { Coin } from '@shared/components/coin/coin';
import { ChipsPipe } from '@shared/pipes/chips-pipe';

const MOST_PER_ORDER = 1_000;

@Component({
  imports: [Coin, ChipsPipe],
  selector: 'app-fridge',
  host: { class: 'flex flex-col gap-2' },
  templateUrl: './fridge.html',
})
export class Fridge {
  readonly items = input.required<readonly FarmStock[]>();

  readonly market = input.required<FarmMarket>();

  readonly busy = input(false);

  readonly sold = output<ItemOrder>();

  protected readonly names = FARM_ITEM_NAMES;

  protected readonly notes = FARM_ITEM_NOTES;

  protected readonly stocked = computed(() => this.items().filter(({ amount }) => amount > 0));

  protected readonly resetTime = computed(() => formatTime(this.market().resetsAt));

  protected sellable({ chips, amount }: FarmStock): number {
    return Math.min(amount, MOST_PER_ORDER, Math.floor(this.market().remainingChips / chips));
  }

  protected sell(stock: FarmStock, amount: number): void {
    if (!this.busy() && amount > 0 && amount <= this.sellable(stock)) {
      this.sold.emit({ item: stock.item, amount });
    }
  }
}
