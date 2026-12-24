import { firstValueFrom } from 'rxjs';
import { form, readonly, validate, FormRoot } from '@angular/forms/signals';
import { input, inject, output, signal, computed, Component, linkedSignal } from '@angular/core';

import { AdminPlayers } from '@core/services/admin-players';

import type { Option } from '@models/option';
import type { Adjustment } from '@models/adjustment';
import type { AdminPlayer } from '@models/admin-player';
import type { AdjustmentForm } from '@models/adjustment-form';
import type { AdjustmentDirection } from '@models/adjustment-direction';

import { ADMIN_ERROR_MESSAGES } from '@constants/admin-error-messages';

import { isRefusal } from '@utils/is-refusal';
import { checkReason } from '@utils/check-reason';
import { formatChips } from '@utils/format-chips';
import { apiErrorCode } from '@utils/api-error-code';
import { describeAmounts } from '@utils/describe-amounts';
import { parseWholeNumber } from '@utils/parse-whole-number';

import { Alert } from '@shared/components/alert/alert';
import { PillGroup } from '@shared/components/pill-group/pill-group';
import { TextField } from '@shared/components/text-field/text-field';

const MAX_AMOUNT = 1_000_000;

const NOT_APPLIED = 'No se pudo hacer el ajuste. Vuelve a intentarlo.';
const LOST =
  'No sabemos si se hizo el ajuste. Míralo en los cambios de administradores; si no está, repítelo igual y no se hará dos veces.';

const EMPTY: AdjustmentForm = { direction: 'give', chips: '', points: '', reason: '' };

@Component({
  imports: [Alert, FormRoot, PillGroup, TextField],
  selector: 'app-adjustment-card',
  host: { class: 'flex' },
  templateUrl: './adjustment-card.html',
})
export class AdjustmentCard {
  private readonly players = inject(AdminPlayers);

  readonly player = input.required<AdminPlayer>();

  readonly changed = output<AdminPlayer>();

  readonly failed = output();

  protected readonly directions: readonly Option<AdjustmentDirection>[] = [
    {
      name: 'Dar',
      value: 'give',
    },
    {
      name: 'Quitar',
      value: 'take',
    },
  ];

  private readonly playerId = computed(() => this.player().id);

  protected readonly model = linkedSignal<string, AdjustmentForm>({
    source: this.playerId,
    computation: () => EMPTY,
  });

  protected readonly form = form(
    this.model,
    (path) => {
      readonly(path, () => this.sending());

      validate(path.chips, ({ value, valueOf }) =>
        !value().trim() && !valueOf(path.points).trim()
          ? { kind: 'nothing', message: 'Escribe cuántas fichas o cuántos puntos.' }
          : checkAmount(value(), this.balanceToTake(valueOf(path.direction), 'chips'), 'fichas'),
      );
      validate(path.points, ({ value, valueOf }) =>
        checkAmount(value(), this.balanceToTake(valueOf(path.direction), 'points'), 'puntos'),
      );
      validate(path.reason, ({ value }) => checkReason(value()));
    },
    {
      submission: {
        action: () => this.send(),
        onInvalid: (invalid) => {
          this.failure.set(null);
          invalid().errorSummary()[0]?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  protected readonly sending = computed(() => this.form().submitting());

  protected readonly failure = linkedSignal<string, string | null>({
    source: this.playerId,
    computation: () => null,
  });

  private readonly applied = signal<string | null>(null);

  protected readonly receipt = computed(() =>
    this.form().dirty() || this.sending() ? null : this.applied(),
  );

  private readonly adjustment = computed((): Adjustment => {
    const { direction, chips, points, reason } = this.model();
    const sign = direction === 'give' ? 1 : -1;

    return {
      chipsDelta: sign * (parseWholeNumber(chips) ?? 0) || 0,
      pointsDelta: sign * (parseWholeNumber(points) ?? 0) || 0,
      reason: reason.trim(),
    };
  });

  protected readonly outcome = computed(() => {
    const { chipsDelta, pointsDelta } = this.adjustment();
    const { chips, points } = this.player().wallet;

    if ((chipsDelta === 0 && pointsDelta === 0) || !this.areAmountsValid()) {
      return null;
    }

    return `Se quedará con ${formatChips(chips + chipsDelta)} fichas y ${formatChips(points + pointsDelta)} puntos.`;
  });

  protected readonly submitLabel = computed(() => {
    const { chipsDelta, pointsDelta } = this.adjustment();
    const verb = this.model().direction === 'give' ? 'Dar' : 'Quitar';

    return this.areAmountsValid()
      ? `${verb} ${describeAmounts(Math.abs(chipsDelta), Math.abs(pointsDelta))}`.trim()
      : verb;
  });

  private readonly keysOfUnfinished = new Map<string, string>();

  protected pick(direction: AdjustmentDirection): void {
    if (!this.sending()) {
      this.applied.set(null);
      this.failure.set(null);
      this.model.update((model) => ({ ...model, direction }));
    }
  }

  private async send(): Promise<void> {
    const { id, displayName } = this.player();
    const adjustment = this.adjustment();
    const content = JSON.stringify([id, adjustment]);
    const key = this.keysOfUnfinished.get(content) ?? crypto.randomUUID();

    this.keysOfUnfinished.set(content, key);
    this.failure.set(null);
    this.applied.set(null);

    try {
      const player = await firstValueFrom(this.players.adjust(id, key, adjustment));

      this.keysOfUnfinished.delete(content);
      this.form().reset({ ...EMPTY, direction: this.model().direction });
      this.applied.set(`Hecho. Está en los movimientos de ${displayName}.`);
      this.changed.emit(player);
    } catch (error) {
      this.failure.set(this.explain(error));
      this.failed.emit();
    }
  }

  private explain(error: unknown): string {
    return isRefusal(error)
      ? (ADMIN_ERROR_MESSAGES.get(apiErrorCode(error) ?? '') ?? NOT_APPLIED)
      : LOST;
  }

  private areAmountsValid(): boolean {
    return this.form.chips().valid() && this.form.points().valid();
  }

  private balanceToTake(direction: AdjustmentDirection, balance: 'chips' | 'points'): number {
    return direction === 'take' ? Math.max(this.player().wallet[balance], 0) : Infinity;
  }
}

function checkAmount(text: string, balance: number, unit: string) {
  if (!text.trim()) {
    return undefined;
  }

  const amount = parseWholeNumber(text);

  if (amount === null) {
    return { kind: 'whole', message: 'Escribe un número, sin signo ni decimales.' };
  }

  if (amount < 1) {
    return { kind: 'least', message: 'El mínimo es 1.' };
  }

  if (amount > balance) {
    return { kind: 'balance', message: `Solo tiene ${formatChips(balance)} ${unit}.` };
  }

  return amount > MAX_AMOUNT
    ? { kind: 'most', message: `El máximo es ${formatChips(MAX_AMOUNT)}.` }
    : undefined;
}
