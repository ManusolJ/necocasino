import type { Observable } from 'rxjs';

import { lucideCloudOff } from '@ng-icons/lucide';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  effect,
  inject,
  signal,
  computed,
  DOCUMENT,
  Component,
  untracked,
  DestroyRef,
  linkedSignal,
} from '@angular/core';

import { FarmStore } from '@core/services/farm-store';
import { FarmSounds } from '@core/services/farm-sounds';
import { WalletStore } from '@core/services/wallet-store';

import type { FarmCrop } from '@models/farm-crop';
import type { FarmItem } from '@models/farm-item';
import type { FarmPlot } from '@models/farm-plot';
import type { ItemOrder } from '@models/item-order';
import type { NecoRemark } from '@models/neco-remark';
import type { FarmResponse } from '@models/farm-response';

import { FARM_ITEM_NAMES } from '@constants/farm-item-names';
import { FARM_ITEM_NOTES } from '@constants/farm-item-notes';
import {
  SOLD,
  BUILT,
  MIXED,
  POKES,
  NIGHTS,
  FRIDAYS,
  PLANTED,
  BUILDING,
  REFUSALS,
  FIRST_DAY,
  HARVESTED,
  CLOCKED_IN,
  SOLD_BRICK,
  LOST_ANSWER,
  SOLD_MONSTER,
  LONGEST_STREAK,
  HARVESTED_DOUBLE,
  WAITING_FOR_CROPS,
  WAITING_FOR_SEEDS,
  WAITING_FOR_VISIT,
  HARVESTED_SEVERAL,
  SOLD_FRIDAY_MONSTER,
  UNEXPLAINED_REFUSAL,
  WAITING_FOR_HARVEST,
  WAITING_FOR_BUILDING,
} from '@constants/farm-lines';

import { isRefusal } from '@utils/is-refusal';
import { formatWait } from '@utils/format-wait';
import { pickRandom } from '@utils/pick-random';
import { formatChips } from '@utils/format-chips';
import { whenVisible } from '@utils/when-visible';
import { apiErrorCode } from '@utils/api-error-code';

import { StateMessage } from '@shared/components/state-message/state-message';

import { Lab } from './lab/lab';
import { Neco } from './neco/neco';
import { Plot } from './plot/plot';
import { Works } from './works/works';
import { Fridge } from './fridge/fridge';
import { ClockIn } from './clock-in/clock-in';

const TICK_MS = 1_000;
const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const REACTION_MS = 5_000;
const SHORTEST_WAIT_MS = 5_000;
const LONGEST_WAIT_MS = 86_400_000;
const WAKES_UP_AT = 8;

@Component({
  imports: [Lab, Neco, Plot, Works, Fridge, ClockIn, StateMessage],
  selector: 'app-farm',
  templateUrl: './farm.html',
  host: {
    class: 'flex flex-col gap-6 lg:gap-8',
  },
})
export class Farm {
  private readonly farmStore = inject(FarmStore);
  private readonly document = inject(DOCUMENT);
  private readonly farmSounds = inject(FarmSounds);
  private readonly destroyRef = inject(DestroyRef);
  private readonly walletStore = inject(WalletStore);

  protected readonly icons = { cloudOff: lucideCloudOff };

  protected readonly names = FARM_ITEM_NAMES;

  protected readonly notes = FARM_ITEM_NOTES;

  protected readonly farm = this.farmStore.farm;

  protected readonly busy = this.farmStore.busy;

  protected readonly loading = this.farmStore.loading;

  protected readonly busyPlots = this.farmStore.busyPlots;

  private readonly clock = signal(Date.now());

  protected readonly now = computed(() => this.clock() + (this.farm()?.clockSkewMs ?? 0));

  protected readonly seed = signal<FarmItem>('milk');

  protected readonly chips = computed(() => this.walletStore.chips() ?? 0);

  protected readonly bricks = computed(
    () => this.farm()?.items.find(({ item }) => item === 'brick')?.amount ?? 0,
  );

  protected readonly emptyPlots = computed(() => this.plotsWhere(({ crop }) => crop === null));

  protected readonly readyPlots = computed(() =>
    this.plotsWhere(({ readyAt }) => readyAt !== null && Date.parse(readyAt) <= this.now()),
  );

  private readonly mood = computed(() => {
    const farm = this.farm();

    if (!farm) {
      return null;
    }

    if (farm.visit.available) {
      return 'visit';
    }

    if (this.readyPlots().length > 0) {
      return 'harvest';
    }

    if (new Date(this.clock()).getHours() < WAKES_UP_AT) {
      return 'night';
    }

    if (farm.buildingEndsAt) {
      return 'building';
    }

    if (this.emptyPlots().length === farm.plots.length) {
      return 'seeds';
    }

    return farm.friday ? 'friday' : 'crops';
  });

  private readonly reaction = signal<NecoRemark | null>(null);

  private readonly resting = linkedSignal<NecoRemark>(() => {
    switch (this.mood()) {
      case 'visit':
        return { line: pickRandom(WAITING_FOR_VISIT), pose: 'wave' };
      case 'harvest':
        return { line: pickRandom(WAITING_FOR_HARVEST), pose: 'impatient' };
      case 'night':
        return { line: pickRandom(NIGHTS), pose: 'sleep' };
      case 'building':
        return { line: pickRandom(WAITING_FOR_BUILDING), pose: 'phone' };
      case 'friday':
        return { line: pickRandom(FRIDAYS), pose: 'dance' };
      case 'seeds':
        return { line: pickRandom(WAITING_FOR_SEEDS), pose: 'idle' };
      default:
        return { line: pickRandom(WAITING_FOR_CROPS), pose: 'sleep' };
    }
  });

  protected readonly remark = computed(() => this.reaction() ?? this.resting());

  private readonly plotCount = computed(() => this.farm()?.plots.length ?? null);

  private readonly nextChangeAt = computed(() => {
    const farm = this.farm();

    return farm
      ? Math.min(
          Date.parse(farm.market.resetsAt),
          farm.buildingEndsAt ? Date.parse(farm.buildingEndsAt) : Infinity,
        ) - farm.clockSkewMs
      : null;
  });

  private pokes = 0;

  private calmingDown: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    if (this.farm()) {
      this.farmStore.reload();
    }

    whenVisible(() => {
      this.clock.set(Date.now());
      this.farmStore.reload();
    });

    const ticking = setInterval(() => this.clock.set(Date.now()), TICK_MS);

    this.destroyRef.onDestroy(() => {
      clearInterval(ticking);
      clearTimeout(this.calmingDown);
      this.farmSounds.hush();
    });

    this.reloadWhenSomethingEnds();
    this.announceNewPlots();
  }

  protected reload(): void {
    this.farmStore.reload();
  }

  protected chooseSeed({ item, minPlots }: FarmCrop): void {
    if ((this.plotCount() ?? 0) >= minPlots) {
      this.seed.set(item);
    }
  }

  protected clockIn(): void {
    this.follow(this.farmStore.visit(), ({ farm, chipsDelta }) => {
      const { chips, streak } = farm.visit;
      const line =
        streak === 1
          ? FIRST_DAY
          : streak === chips.length
            ? LONGEST_STREAK
            : pickRandom(CLOCKED_IN);

      this.react({
        line: fill(line, { chips: describeChips(chipsDelta), streak: String(streak) }),
        pose: 'cheer',
        sound: 'good-boy',
      });
    });
  }

  protected plantAll(): void {
    this.plant(this.emptyPlots());
  }

  protected plant(plots: readonly number[]): void {
    const seed = this.seed();
    const crop = this.farm()?.crops.find(({ item }) => item === seed);

    if (!crop || plots.length === 0 || plots.some((plot) => this.busyPlots().has(plot))) {
      return;
    }

    this.follow(this.farmStore.plant(seed, plots), () => {
      this.farmSounds.play('plant');
      this.react({
        line: fill(pickRandom(PLANTED[seed] ?? WAITING_FOR_CROPS), {
          time: formatWait(crop.minutes * MINUTE_MS),
        }),
        pose: 'idle',
      });
    });
  }

  protected harvestAll(): void {
    this.harvest(this.readyPlots());
  }

  protected harvest(plots: readonly number[]): void {
    if (plots.length === 0 || plots.some((plot) => this.busyPlots().has(plot))) {
      return;
    }

    this.follow(this.farmStore.harvest(plots), ({ gained, doubled }) => {
      this.farmSounds.play('harvest');

      if (doubled.length > 0) {
        this.react({ line: pickRandom(HARVESTED_DOUBLE), pose: 'shock', sound: 'voice' });
        return;
      }

      const lines = gained.length === 1 ? HARVESTED[gained[0].item] : undefined;

      this.react({ line: pickRandom(lines ?? HARVESTED_SEVERAL), pose: 'cheer' });
    });
  }

  protected mix(order: ItemOrder): void {
    this.follow(this.farmStore.mix(order), () => {
      const remarks = MIXED[order.item];
      this.farmSounds.play('mix');

      if (remarks) {
        this.react(pickRandom(remarks));
      }
    });
  }

  protected sell(order: ItemOrder): void {
    this.follow(this.farmStore.sell(order), ({ farm, chipsDelta }) => {
      this.farmSounds.play('sell');
      this.react({
        line: fill(this.saleLine(order.item, farm.friday), { chips: describeChips(chipsDelta) }),
        pose: order.item === 'brick' ? 'shrug' : 'laugh',
      });
    });
  }

  protected build(): void {
    const hours = this.farm()?.expansion?.hours ?? 0;

    this.follow(this.farmStore.build(), () => {
      this.farmSounds.play('build');
      this.react({
        line: fill(pickRandom(BUILDING), { time: formatWait(hours * HOUR_MS) }),
        pose: 'shrug',
        sound: 'voice',
      });
    });
  }

  protected poke(): void {
    this.react(POKES[this.pokes % POKES.length]);
    this.pokes += 1;
  }

  protected calmDown(): void {
    clearTimeout(this.calmingDown);
    this.reaction.update((reaction) => {
      if (reaction) {
        this.resting.update(({ pose }) => ({ line: reaction.line, pose }));
      }

      return null;
    });
  }

  private react(remark: NecoRemark): void {
    clearTimeout(this.calmingDown);
    this.reaction.set({ ...remark });
    this.calmingDown = setTimeout(() => this.calmDown(), REACTION_MS);

    if (remark.sound) {
      this.farmSounds.play(remark.sound);
    }
  }

  private follow(
    answer: Observable<FarmResponse>,
    succeed: (response: FarmResponse) => void,
  ): void {
    answer.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: succeed,
      error: (error: unknown) => {
        const line = isRefusal(error)
          ? (REFUSALS.get(apiErrorCode(error) ?? '') ?? UNEXPLAINED_REFUSAL)
          : LOST_ANSWER;

        this.react({ line, pose: 'glare' });
      },
    });
  }

  private saleLine(item: FarmItem, friday: boolean): string {
    if (item === 'brick') {
      return SOLD_BRICK;
    }

    if (item === 'monster') {
      return friday ? SOLD_FRIDAY_MONSTER : SOLD_MONSTER;
    }

    return pickRandom(SOLD);
  }

  private plotsWhere(matches: (plot: FarmPlot) => boolean): number[] {
    return (this.farm()?.plots ?? []).filter(matches).map(({ plot }) => plot);
  }

  private reloadWhenSomethingEnds(): void {
    effect((onCleanup) => {
      const at = this.nextChangeAt();

      if (at === null || this.loading()) {
        return;
      }

      const wait = Math.min(LONGEST_WAIT_MS, Math.max(at - Date.now(), SHORTEST_WAIT_MS));
      const timer = setTimeout(() => {
        if (this.document.visibilityState === 'visible') {
          this.farmStore.reload();
        }
      }, wait);

      onCleanup(() => clearTimeout(timer));
    });
  }

  private announceNewPlots(): void {
    let known: number | null = null;

    effect(() => {
      const count = this.plotCount();

      if (known !== null && count !== null && count > known) {
        untracked(() => this.react({ line: BUILT, pose: 'dance', sound: 'burunyuu' }));
      }

      known = count;
    });
  }
}

function fill(line: string, values: Record<string, string>): string {
  return line.replace(/\{(\w+)\}/g, (gap, name: string) => values[name] ?? gap);
}

function describeChips(chips: number): string {
  return `${formatChips(chips)} fichas`;
}
