import { firstValueFrom } from 'rxjs';
import { form, readonly, validate, FormRoot } from '@angular/forms/signals';
import { input, inject, output, computed, Component, linkedSignal } from '@angular/core';

import { AdminPlayers } from '@core/services/admin-players';

import type { AdminPlayer } from '@models/admin-player';

import { ADMIN_ERROR_MESSAGES } from '@constants/admin-error-messages';

import { checkReason } from '@utils/check-reason';
import { apiErrorCode } from '@utils/api-error-code';

import { Alert } from '@shared/components/alert/alert';
import { TextField } from '@shared/components/text-field/text-field';

const NOT_DONE = 'No se pudo hacer el cambio. Vuelve a intentarlo.';

@Component({
  imports: [Alert, FormRoot, TextField],
  selector: 'app-access-card',
  host: { class: 'flex' },
  templateUrl: './access-card.html',
})
export class AccessCard {
  private readonly players = inject(AdminPlayers);

  readonly player = input.required<AdminPlayer>();

  readonly changed = output<AdminPlayer>();

  readonly failed = output();

  private readonly playerId = computed(() => this.player().id);

  private readonly model = linkedSignal<string, { reason: string }>({
    source: this.playerId,
    computation: () => ({ reason: '' }),
  });

  protected readonly form = form(
    this.model,
    (path) => {
      readonly(path, () => this.sending());
      validate(path.reason, ({ value }) => checkReason(value()));
    },
    {
      submission: {
        action: () => this.send(),
        onInvalid: (invalid) => invalid.reason().focusBoundControl(),
      },
    },
  );

  protected readonly sending = computed(() => this.form().submitting());

  protected readonly failure = linkedSignal<string, string | null>({
    source: this.playerId,
    computation: () => null,
  });

  private async send(): Promise<void> {
    const { id, blocked } = this.player();
    const reason = this.model().reason.trim();

    this.failure.set(null);

    try {
      const player = await firstValueFrom(
        blocked ? this.players.unblock(id, reason) : this.players.block(id, reason),
      );

      this.form().reset({ reason: '' });
      this.changed.emit(player);
    } catch (error) {
      this.failure.set(ADMIN_ERROR_MESSAGES.get(apiErrorCode(error) ?? '') ?? NOT_DONE);
      this.failed.emit();
    }
  }
}
