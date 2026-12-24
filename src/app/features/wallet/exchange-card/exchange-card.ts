import { form, disabled, FormRoot, validate, FormField } from '@angular/forms/signals';
import {
  input,
  effect,
  inject,
  computed,
  Component,
  untracked,
  DestroyRef,
  linkedSignal,
} from '@angular/core';

import { WalletStore } from '@core/services/wallet-store';
import { ExchangeStore } from '@core/services/exchange-store';

import type { Wallet } from '@models/wallet';
import type { ExchangeKind } from '@models/exchange-kind';

import { API_ERROR_MESSAGES } from '@constants/api-error-messages';

import { formatTime } from '@utils/format-moment';
import { formatChips } from '@utils/format-chips';
import { parseWholeNumber } from '@utils/parse-whole-number';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { PluralPipe } from '@shared/pipes/plural-pipe';
import { Alert } from '@shared/components/alert/alert';

const UNEXPLAINED_REFUSAL = 'No se pudo hacer el cambio. Vuelve a intentarlo.';

const CODES_ABOUT_THE_BALANCE: readonly string[] = [
  'insufficient_chips',
  'insufficient_points',
  'cash_out_limit_reached',
];

@Component({
  imports: [Alert, FormRoot, FormField, ChipsPipe, PluralPipe],
  selector: 'app-exchange-card',
  host: { class: 'flex' },
  templateUrl: './exchange-card.html',
})
export class ExchangeCard {
  private readonly walletStore = inject(WalletStore);
  private readonly exchangeStore = inject(ExchangeStore);

  readonly wallet = input.required<Wallet>();

  readonly kind = input.required<ExchangeKind>();

  private readonly state = computed(() => this.exchangeStore.state(this.kind()));

  private readonly entry = computed(() => this.state().receipt);

  private readonly model = linkedSignal({
    source: this.kind,
    computation: () => {
      const { sending, lost } = untracked(this.state);

      return { points: String((sending ?? lost.at(-1))?.points ?? '') };
    },
  });

  private readonly points = computed(() => parseWholeNumber(this.model().points));

  protected readonly form = form(
    this.model,
    (path) => {
      disabled(path, { when: () => this.wallet().exchange.excluded });
      validate(path.points, () => {
        const message = this.problemWith(this.points());

        return message ? { kind: 'amount', message } : undefined;
      });
    },
    {
      submission: {
        action: async () => this.exchangeStore.send(this.kind(), this.points() ?? 0),
        onInvalid: (invalid) => {
          this.exchangeStore.acknowledge(this.kind());
          invalid.points().focusBoundControl();
        },
      },
    },
  );

  protected readonly buying = computed(() => this.kind() === 'buy');

  protected readonly sending = computed(() => this.state().sending !== null);

  protected readonly cashOut = computed(() => this.wallet().exchange.cashOut);

  protected readonly usedPercent = computed(() => {
    const { usedPoints, limitPoints } = this.cashOut();

    return (100 * usedPoints) / limitPoints;
  });

  protected readonly resetTime = computed(() => formatTime(this.cashOut().resetsAt));

  protected readonly chipsPerPoint = computed(() => {
    const { buyChipsPerPoint, cashOutChipsPerPoint } = this.wallet().exchange;

    return this.buying() ? buyChipsPerPoint : cashOutChipsPerPoint;
  });

  protected readonly chips = computed(() => (this.points() ?? 0) * this.chipsPerPoint());

  protected readonly receipt = computed(() => {
    const entry = this.entry();

    if (!entry || this.model().points) {
      return null;
    }

    return this.buying()
      ? `Has comprado ${formatChips(entry.chipsDelta)} fichas.`
      : `Has recibido ${this.countPoints(entry.pointsDelta)}.`;
  });

  protected readonly problem = computed(() => {
    const field = this.form.points();

    return field.touched() && !this.receipt() ? field.errors()[0]?.message : undefined;
  });

  protected readonly failure = computed(() => this.refusalMessage() ?? this.lostMessage());

  protected readonly hintTone = computed(() => {
    if (this.problem()) {
      return 'text-danger';
    }

    return this.receipt() ? 'text-success' : 'text-muted';
  });

  constructor() {
    effect(() => {
      if (this.entry()) {
        untracked(() => this.form().reset({ points: '' }));
      }
    });

    inject(DestroyRef).onDestroy(() => this.exchangeStore.acknowledge(this.kind()));
  }

  protected fillMaximum(): void {
    this.form.points().value.set(String(this.cashOut().maxPoints));
  }

  private refusalMessage(): string | null {
    const { refusal } = this.state();

    if (!refusal || refusal.points !== this.points() || this.problem()) {
      return null;
    }

    const code = refusal.code ?? '';
    const outdated =
      CODES_ABOUT_THE_BALANCE.includes(code) && refusal.wallet !== this.walletStore.wallet();

    return outdated ? null : (API_ERROR_MESSAGES.get(code) ?? UNEXPLAINED_REFUSAL);
  }

  private lostMessage(): string | null {
    const { sending, lost } = this.state();
    const attempt = lost.find((other) => other.points === this.points()) ?? lost.at(-1);

    if (sending || !attempt) {
      return null;
    }

    return `No sabemos si se completó el cambio de ${this.countPoints(attempt.points)}. Repítelo con la misma cantidad y no se te cobrará dos veces.`;
  }

  private problemWith(points: number | null): string | null {
    const { chips, points: ownPoints } = this.wallet();
    const { sending, lost } = this.state();

    if (!points) {
      return 'Escribe cuántos puntos, sin decimales.';
    }

    if (sending?.points === points || lost.some((attempt) => attempt.points === points)) {
      return null;
    }

    if (this.buying()) {
      return points > ownPoints ? 'No tienes tantos puntos.' : null;
    }

    if (points * this.chipsPerPoint() > chips) {
      return 'No tienes tantas fichas.';
    }

    return points > this.cashOut().remainingPoints ? 'Te pasas del límite de puntos de hoy.' : null;
  }

  private countPoints(points: number): string {
    return `${formatChips(points)} ${points === 1 ? 'punto' : 'puntos'}`;
  }
}
