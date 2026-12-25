import type { Observable } from 'rxjs';

import { HttpClient, httpResource } from '@angular/common/http';
import { inject, signal, Service, computed, untracked, linkedSignal } from '@angular/core';
import {
  tap,
  EMPTY,
  retry,
  timer,
  Subject,
  concatMap,
  catchError,
  throwError,
  ReplaySubject,
} from 'rxjs';

import { environment } from '@env/environment';

import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';

import type { Me } from '@models/me';
import type { Farm } from '@models/farm';
import type { FarmItem } from '@models/farm-item';
import type { ItemOrder } from '@models/item-order';
import type { KnownFarm } from '@models/known-farm';
import type { FarmAction } from '@models/farm-action';
import type { FarmResponse } from '@models/farm-response';

import { isRefusal } from '@utils/is-refusal';

const FARM_URL = `${environment.apiUrl}/api/farm`;

const RETRIES = 2;
const RETRY_PAUSE_MS = 1_000;

interface Job {
  me: Me | null;
  key: string;
  body: unknown;
  action: FarmAction;
  plots: readonly number[];
  answer: ReplaySubject<FarmResponse>;
}

@Service()
export class FarmStore {
  private readonly http = inject(HttpClient);
  private readonly walletStore = inject(WalletStore);
  private readonly sessionStore = inject(SessionStore);

  private readonly version = signal(0);

  private readonly resource = httpResource<KnownFarm>(
    () => {
      this.version();

      return this.sessionStore.me() ? FARM_URL : undefined;
    },
    { parse: (answer) => withClockSkew(answer as Farm) },
  );

  private readonly lastKnown = linkedSignal<
    { me: Me | null; answer: KnownFarm | null },
    KnownFarm | null
  >({
    source: () => ({
      me: this.sessionStore.me(),
      answer: this.resource.hasValue() ? this.resource.value() : null,
    }),
    computation: ({ me, answer }, previous) => {
      const known = me && previous?.source.me === me ? previous.value : null;

      return answer && known ? newest(answer, known) : (answer ?? known);
    },
  });

  private readonly jobs = signal<readonly Job[]>([]);

  private readonly queue = new Subject<Job>();

  readonly farm = this.lastKnown.asReadonly();

  readonly loading = this.resource.isLoading;

  readonly busy = computed(() => this.jobs().length > 0);

  readonly busyPlots = computed(() => new Set(this.jobs().flatMap(({ plots }) => plots)));

  constructor() {
    this.queue.pipe(concatMap((job) => this.perform(job))).subscribe();
  }

  reload(): void {
    this.version.update((version) => version + 1);
  }

  visit(): Observable<FarmResponse> {
    return this.enqueue('visit');
  }

  plant(crop: FarmItem, plots: readonly number[]): Observable<FarmResponse> {
    return this.enqueue('plant', { crop, plots }, plots);
  }

  harvest(plots: readonly number[]): Observable<FarmResponse> {
    return this.enqueue('harvest', { plots }, plots);
  }

  mix(order: ItemOrder): Observable<FarmResponse> {
    return this.enqueue('mix', order);
  }

  sell(order: ItemOrder): Observable<FarmResponse> {
    return this.enqueue('sell', order);
  }

  build(): Observable<FarmResponse> {
    return this.enqueue('build');
  }

  private enqueue(
    action: FarmAction,
    body: unknown = null,
    plots: readonly number[] = [],
  ): Observable<FarmResponse> {
    const job: Job = {
      body,
      plots,
      action,
      key: crypto.randomUUID(),
      me: untracked(this.sessionStore.me),
      answer: new ReplaySubject<FarmResponse>(1),
    };

    this.jobs.update((jobs) => [...jobs, job]);
    this.queue.next(job);

    return job.answer;
  }

  private perform(job: Job): Observable<FarmResponse> {
    if (!this.isCurrent(job)) {
      this.finish(job);

      return EMPTY;
    }

    return this.http
      .post<FarmResponse>(`${FARM_URL}/${job.action}`, job.body, {
        headers: { 'Idempotency-Key': job.key },
      })
      .pipe(
        retry({
          count: RETRIES,
          delay: (error) => (isRefusal(error) ? throwError(() => error) : timer(RETRY_PAUSE_MS)),
        }),
        tap((response) => {
          if (this.isCurrent(job)) {
            this.show(response);
            this.finish(job, response);
          } else {
            this.finish(job);
          }
        }),
        catchError((error: unknown) => {
          this.finish(job);

          if (this.isCurrent(job)) {
            job.answer.error(error);
            this.reload();
          }

          return EMPTY;
        }),
      );
  }

  private show({ farm, chips, chipsDelta }: FarmResponse): void {
    this.lastKnown.set(withClockSkew(farm));

    if (chipsDelta !== 0) {
      this.walletStore.showChips(chips);
      this.walletStore.reload();
    }
  }

  private finish(job: Job, response?: FarmResponse): void {
    this.jobs.update((jobs) => jobs.filter((other) => other !== job));

    if (response) {
      job.answer.next(response);
      job.answer.complete();
    }
  }

  private isCurrent(job: Job): boolean {
    return untracked(this.sessionStore.me) === job.me;
  }
}

function withClockSkew(farm: Farm): KnownFarm {
  return { ...farm, clockSkewMs: Date.parse(farm.now) - Date.now() };
}

function newest(one: KnownFarm, other: KnownFarm): KnownFarm {
  return Date.parse(one.now) >= Date.parse(other.now) ? one : other;
}
