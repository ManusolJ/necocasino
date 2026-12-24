import type { ElementRef } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

import { firstValueFrom } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { Router, RouterLink } from '@angular/router';
import { form, FormRoot, disabled, readonly, validate, FormField } from '@angular/forms/signals';
import {
  lucideSearchX,
  lucideCloudOff,
  lucideArrowLeft,
  lucideArrowRight,
  lucideChevronDown,
} from '@ng-icons/lucide';
import {
  input,
  inject,
  signal,
  computed,
  Injector,
  Component,
  viewChild,
  linkedSignal,
  afterNextRender,
} from '@angular/core';

import { AdminCatalog } from '@core/services/admin-catalog';

import type { Option } from '@models/option';
import type { GameForm } from '@models/game-form';
import type { GameRisk } from '@models/game-risk';
import type { GameType } from '@models/game-type';
import type { AdminGame } from '@models/admin-game';
import type { UnsavedPage } from '@models/unsaved-page';

import { NEW_GAME } from '@constants/new-game';
import { RISK_LABELS } from '@constants/risk-labels';
import { GAME_TYPE_LABELS } from '@constants/game-type-labels';
import { API_ERROR_MESSAGES } from '@constants/api-error-messages';

import { toGameForm } from '@utils/to-game-form';
import { formatChips } from '@utils/format-chips';
import { toGameDraft } from '@utils/to-game-draft';
import { apiErrorCode } from '@utils/api-error-code';
import { parseWholeNumber } from '@utils/parse-whole-number';

import { Alert } from '@shared/components/alert/alert';
import { Switch } from '@shared/components/switch/switch';
import { TextField } from '@shared/components/text-field/text-field';
import { StateMessage } from '@shared/components/state-message/state-message';

const MAX_PLAYERS = 100;
const MAX_ENTRY_CHIPS = 1_000_000;

const NOT_SAVED = 'No se pudo guardar. Vuelve a intentarlo.';

@Component({
  imports: [Alert, NgIcon, Switch, FormRoot, FormField, TextField, RouterLink, StateMessage],
  selector: 'app-game-editor',
  templateUrl: './game-editor.html',
  host: {
    class: 'flex flex-col gap-6 lg:gap-8',
    '(window:beforeunload)': 'warnBeforeUnload($event)',
  },
})
export class GameEditor implements UnsavedPage {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly catalog = inject(AdminCatalog);

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');

  readonly kind = input.required<string>();

  protected readonly icons = {
    searchX: lucideSearchX,
    cloudOff: lucideCloudOff,
    arrowLeft: lucideArrowLeft,
    arrowRight: lucideArrowRight,
    chevronDown: lucideChevronDown,
  };

  protected readonly types: readonly Option<GameType>[] = [
    {
      name: GAME_TYPE_LABELS.chance,
      value: 'chance',
    },
    {
      name: GAME_TYPE_LABELS.skill,
      value: 'skill',
    },
  ];

  protected readonly risks: readonly Option<GameRisk>[] = [
    {
      name: RISK_LABELS.low,
      value: 'low',
    },
    {
      name: RISK_LABELS.medium,
      value: 'medium',
    },
    {
      name: RISK_LABELS.high,
      value: 'high',
    },
    {
      name: RISK_LABELS.variable,
      value: 'variable',
    },
  ];

  protected readonly games = this.catalog.list();

  protected readonly game = computed(() =>
    this.games.hasValue()
      ? this.games.value().games.find((game) => game.kind === this.kind())
      : undefined,
  );

  protected readonly missing = computed(
    () => this.games.hasValue() && this.games.value().missing.includes(this.kind()),
  );

  protected readonly refused = computed(() => apiErrorCode(this.games.error()) === 'not_admin');

  private readonly model = linkedSignal<GameForm>(() => toGameForm(this.game() ?? NEW_GAME));

  protected readonly form = form(
    this.model,
    (path) => {
      const sending = () => this.sending();

      readonly(path, sending);
      disabled(path.type, sending);
      disabled(path.risk, sending);

      validate(path.name, ({ value }) => checkText(value(), 'Escribe el nombre.', 40));
      validate(path.shortDescription, ({ value }) =>
        checkText(value(), 'Escribe la frase de la tarjeta.', 120),
      );
      validate(path.description, ({ value }) => checkText(value(), 'Escribe cómo se juega.', 1000));
      validate(path.minEntryChips, ({ value }) => checkNumber(value(), MAX_ENTRY_CHIPS));
      validate(path.maxEntryChips, ({ value, valueOf }) =>
        checkNumber(value(), MAX_ENTRY_CHIPS, valueOf(path.minEntryChips)),
      );
      validate(path.minPlayers, ({ value }) => checkNumber(value(), MAX_PLAYERS));
      validate(path.maxPlayers, ({ value, valueOf }) =>
        checkNumber(value(), MAX_PLAYERS, valueOf(path.minPlayers)),
      );
    },
    {
      submission: {
        action: () => this.save(),
        onInvalid: (invalid) => {
          this.failure.set(null);
          invalid().errorSummary()[0]?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  protected readonly sending = computed(() => this.form().submitting());

  readonly unsaved = computed(() => this.form().dirty());

  protected readonly failure = linkedSignal<string, string | null>({
    source: this.kind,
    computation: () => null,
  });

  private readonly saved = signal<AdminGame | null>(null);

  protected readonly receipt = computed(() => {
    const saved = this.saved();

    if (saved?.kind !== this.kind() || this.form().dirty() || this.sending()) {
      return null;
    }

    return saved.hidden
      ? 'Guardado. Está oculto, así que solo lo ven los administradores.'
      : 'Guardado. Los jugadores ya pueden verlo.';
  });

  protected change(field: FieldTree<boolean>, on: boolean): void {
    field().value.set(on);
    field().markAsDirty();
  }

  protected warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.unsaved()) {
      event.preventDefault();
    }
  }

  protected goToList(): void {
    void this.router.navigateByUrl('/admin');
  }

  private async save(): Promise<void> {
    const kind = this.kind();

    this.saved.set(null);
    this.failure.set(null);

    try {
      const saved = await firstValueFrom(this.catalog.save(kind, toGameDraft(this.model())));

      this.games.update((list) => ({
        games: [saved, ...(list?.games ?? []).filter((game) => game.kind !== kind)],
        missing: (list?.missing ?? []).filter((other) => other !== kind),
      }));
      this.form().reset();
      this.saved.set(saved);
    } catch (error) {
      this.failure.set(API_ERROR_MESSAGES.get(apiErrorCode(error) ?? '') ?? NOT_SAVED);
    }

    this.showOutcome();
  }

  private showOutcome(): void {
    afterNextRender(() => this.outcome()?.nativeElement.scrollIntoView({ block: 'nearest' }), {
      injector: this.injector,
    });
  }
}

function checkText(text: string, whenBlank: string, limit: number) {
  const { length } = text.trim();

  if (length === 0) {
    return { kind: 'blank', message: whenBlank };
  }

  return length > limit
    ? {
        kind: 'long',
        message: `Tiene ${formatChips(length)} caracteres y el máximo es ${formatChips(limit)}.`,
      }
    : undefined;
}

function checkNumber(text: string, most: number, minimum = '1') {
  const number = parseWholeNumber(text);

  if (number === null) {
    return { kind: 'whole', message: 'Escribe un número, sin decimales.' };
  }

  if (number < 1) {
    return { kind: 'least', message: 'El mínimo es 1.' };
  }

  if (number > most) {
    return { kind: 'most', message: `El máximo es ${formatChips(most)}.` };
  }

  return number < (parseWholeNumber(minimum) ?? 1)
    ? { kind: 'order', message: 'No puede ser menor que el mínimo.' }
    : undefined;
}
