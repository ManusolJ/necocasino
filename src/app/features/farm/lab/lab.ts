import { input, output, computed, Component } from '@angular/core';

import type { FarmItem } from '@models/farm-item';
import type { FarmStock } from '@models/farm-stock';
import type { ItemOrder } from '@models/item-order';
import type { FarmRecipe } from '@models/farm-recipe';

import { FARM_ITEM_NAMES } from '@constants/farm-item-names';

const MOST_PER_ORDER = 1_000;

@Component({
  imports: [],
  selector: 'app-lab',
  host: { class: 'flex flex-col gap-2' },
  templateUrl: './lab.html',
})
export class Lab {
  readonly recipes = input.required<readonly FarmRecipe[]>();

  readonly items = input.required<readonly FarmStock[]>();

  readonly busy = input(false);

  readonly mixed = output<ItemOrder>();

  protected readonly names = FARM_ITEM_NAMES;

  private readonly amounts = computed(
    () => new Map(this.items().map(({ item, amount }) => [item, amount])),
  );

  protected amountOf(item: FarmItem): number {
    return this.amounts().get(item) ?? 0;
  }

  protected mixable({ ingredients }: FarmRecipe): number {
    return Math.min(MOST_PER_ORDER, ...ingredients.map((item) => this.amountOf(item)));
  }

  protected mix(recipe: FarmRecipe, amount: number): void {
    if (!this.busy() && amount > 0 && amount <= this.mixable(recipe)) {
      this.mixed.emit({ item: recipe.item, amount });
    }
  }
}
