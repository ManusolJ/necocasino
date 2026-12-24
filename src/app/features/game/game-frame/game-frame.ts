import type { HttpResourceRef } from '@angular/common/http';

import { lucideCloudOff } from '@ng-icons/lucide';
import { DomSanitizer } from '@angular/platform-browser';
import {
  input,
  effect,
  inject,
  signal,
  computed,
  DOCUMENT,
  Component,
  untracked,
  viewChild,
  DestroyRef,
  ElementRef,
  linkedSignal,
} from '@angular/core';

import { environment } from '@env/environment';

import { SoundStore } from '@core/services/sound-store';
import { ThemeStore } from '@core/services/theme-store';
import { GameCatalog } from '@core/services/game-catalog';
import { RoundClient } from '@core/services/round-client';
import { WalletStore } from '@core/services/wallet-store';
import { SessionStore } from '@core/services/session-store';

import type { Palette } from '@models/palette';
import type { ActMessage } from '@models/act-message';
import type { GameDetail } from '@models/game-detail';
import type { FrameStatus } from '@models/frame-status';
import type { HeldBalance } from '@models/held-balance';
import type { OpenMessage } from '@models/open-message';
import type { FrameMessage } from '@models/frame-message';
import type { RoundResponse } from '@models/round-response';

import { PROTOCOL_VERSION } from '@constants/protocol-version';
import { API_ERROR_MESSAGES } from '@constants/api-error-messages';

import { isRefusal } from '@utils/is-refusal';
import { readPalette } from '@utils/read-palette';
import { apiErrorCode } from '@utils/api-error-code';
import { apiErrorRound } from '@utils/api-error-round';
import { describeResult } from '@utils/describe-result';
import { parseGameMessage } from '@utils/parse-game-message';

import { Alert } from '@shared/components/alert/alert';
import { StateMessage } from '@shared/components/state-message/state-message';

const LOAD_TIMEOUT_MS = 60_000;
const REVEAL_TIMEOUT_MS = 15_000;

const WAIT = 'wait';

const UNEXPLAINED_REFUSAL = 'No se pudo jugar la partida. Vuelve a intentarlo.';
const STILL_BUSY = 'Tu partida anterior sigue en marcha. Espera un momento.';
const LOST_ANSWER =
  'No sabemos si se llegó a jugar la partida. Compruébalo en los movimientos de tu cartera.';
const NO_NEWS = 'Se ha cortado la conexión con la mesa. Seguimos intentándolo.';

@Component({
  imports: [Alert, StateMessage],
  selector: 'app-game-frame',
  templateUrl: './game-frame.html',
  host: { class: 'relative flex flex-col bg-felt', '(window:message)': 'receive($event)' },
})
export class GameFrame {
  private readonly document = inject(DOCUMENT);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly soundStore = inject(SoundStore);
  private readonly themeStore = inject(ThemeStore);
  private readonly roundClient = inject(RoundClient);
  private readonly walletStore = inject(WalletStore);
  private readonly sessionStore = inject(SessionStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly game = input.required<GameDetail>();

  protected readonly icons = { cloudOff: lucideCloudOff };

  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');

  private readonly player = inject(GameCatalog).player();

  private readonly openRound = this.roundClient.findOpen(() => this.game().kind);

  private readonly ready = signal(false);

  private readonly started = signal(false);

  private readonly broken = signal(false);

  private readonly roundOpen = signal(false);

  protected readonly problem = signal<string | null>(null);

  protected readonly result = signal('');

  protected readonly status = computed<FrameStatus>(() => {
    if (this.player.hasValue() && this.player.value().protocol !== PROTOCOL_VERSION) {
      return 'unavailable';
    }

    if (this.broken()) {
      return 'failed';
    }

    if (this.started()) {
      return 'playing';
    }

    return this.unreadable(this.player) || this.unreadable(this.openRound) || this.walletMissing()
      ? 'failed'
      : 'loading';
  });

  private readonly hasNoRound = computed(() => {
    if (this.status() === 'playing') {
      return !this.roundOpen();
    }

    return (
      this.status() === 'loading' &&
      !this.openRound.isLoading() &&
      this.openRound.hasValue() &&
      this.openRound.value().round === null
    );
  });

  readonly needsChips = linkedSignal<{ short: boolean; loading: boolean }, boolean>({
    source: () => {
      const chips = this.walletStore.chips();

      return {
        short: this.hasNoRound() && chips !== null && chips < this.game().minEntryChips,
        loading: this.walletStore.loading(),
      };
    },
    computation: ({ short, loading }, previous) =>
      short && (!loading || (previous?.value ?? false)),
  });

  protected readonly src = computed(() => {
    const page = this.playerPage();

    if (!page) {
      return null;
    }

    const options = new URLSearchParams({
      game: this.game().kind,
      theme: untracked(this.themeStore.theme),
    });

    return this.sanitizer.bypassSecurityTrustResourceUrl(`${page}#${options}`);
  });

  private readonly playerPage = computed(() => {
    if (environment.playerUrl) {
      return environment.playerUrl;
    }

    return this.player.hasValue()
      ? `${environment.gamesUrl}/player/${encodeURIComponent(this.player.value().version)}/index.html`
      : null;
  });

  private readonly volume = computed(() => this.soundStore.level() / 100);

  private readonly walletMissing = computed(
    () => this.walletStore.chips() === null && !this.walletStore.loading(),
  );

  private readonly keys = new Map<string, string>();

  private busy = false;

  private destroyed = false;

  private chipsShown: number | null = null;

  private held: HeldBalance | null = null;

  private revealTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect((onCleanup) => {
      if (this.status() !== 'loading') {
        return;
      }

      const timer = setTimeout(() => this.broken.set(true), LOAD_TIMEOUT_MS);

      onCleanup(() => clearTimeout(timer));
    });

    effect(() => {
      const chips = this.walletStore.chips();

      if (
        this.ready() &&
        !this.openRound.isLoading() &&
        this.openRound.hasValue() &&
        chips !== null
      ) {
        untracked(() => this.start(chips));
      }
    });

    effect(() => {
      const chips = this.walletStore.chips();

      if (chips !== null && chips !== this.chipsShown && untracked(this.started)) {
        this.send({ type: 'chips', chips });
        this.chipsShown = chips;
      }
    });

    effect(() => {
      const theme = this.themeStore.theme();

      if (untracked(this.started)) {
        this.send({ type: 'theme', theme, palette: this.palette() });
      }
    });

    effect(() => {
      const volume = this.volume();

      if (untracked(this.started)) {
        this.send({ type: 'volume', volume });
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.release();
      this.destroyed = true;
    });
  }

  protected receive({ data, origin, source }: MessageEvent): void {
    const from = this.frame()?.nativeElement.contentWindow;
    const message =
      from && source === from && origin === environment.gamesUrl ? parseGameMessage(data) : null;

    switch (message?.type) {
      case 'ready':
        this.startAgain();
        this.ready.set(true);
        break;
      case 'failed':
        this.release();
        this.broken.set(true);
        break;
      case 'open':
      case 'act':
        this.play(message);
        break;
      case 'revealed':
        if (message.requestId === this.held?.requestId) {
          this.release();
        }
        break;
    }
  }

  protected retry(): void {
    this.ready.set(false);
    this.started.set(false);
    this.broken.set(false);
    this.problem.set(null);
    this.player.reload();
    this.openRound.reload();
    this.walletStore.reload();
  }

  fillScreen(): void {
    this.host.nativeElement
      .requestFullscreen()
      .then(() => this.frame()?.nativeElement.focus())
      .catch(() => {});
  }

  private startAgain(): void {
    if (!this.started()) {
      return;
    }

    this.release();
    this.started.set(false);
    this.openRound.reload();
  }

  private unreadable(resource: HttpResourceRef<unknown>): boolean {
    return resource.error() !== undefined && !resource.isLoading();
  }

  private start(chips: number): void {
    if (this.started()) {
      return;
    }

    const round = this.openRound.value()?.round ?? null;

    this.chipsShown = chips;
    this.started.set(true);
    this.roundOpen.set(round !== null);
    this.send({
      type: 'init',
      game: this.game(),
      round,
      chips,
      volume: this.volume(),
      theme: this.themeStore.theme(),
      palette: this.palette(),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }

  private play(message: OpenMessage | ActMessage): void {
    const { requestId } = message;

    if (this.busy) {
      this.problem.set(STILL_BUSY);
      this.send({ type: 'error', requestId, code: 'busy' });
      return;
    }

    const asking = message.type === 'act' && message.action === WAIT;

    this.release();
    this.busy = true;

    if (!asking) {
      this.walletStore.pause();
      this.problem.set(null);
      this.result.set('');
    }

    const me = this.sessionStore.me();
    const frame = this.frame();
    const key = this.keys.get(requestId) ?? crypto.randomUUID();
    this.keys.set(requestId, key);

    const answer =
      message.type === 'open'
        ? this.roundClient.open(this.game().kind, key, message)
        : this.roundClient.act(key, message);

    const finish = (apply: () => void) => {
      this.busy = false;

      if (this.sessionStore.me() !== me) {
        return;
      }

      if (this.destroyed || this.frame() !== frame) {
        this.walletStore.reload();
      } else {
        apply();
      }
    };

    answer.subscribe({
      next: (response) =>
        finish(() => {
          this.problem.update((problem) => (problem === NO_NEWS ? null : problem));
          this.show(requestId, response);
        }),
      error: (error: unknown) => finish(() => this.explain(requestId, error, asking)),
    });
  }

  private show(requestId: string, { round, chips }: RoundResponse): void {
    const settled = round.state === 'settled';

    this.chipsShown = chips;
    this.held = {
      requestId,
      chips,
      result: settled ? describeResult(round) : '',
      roundOpen: !settled,
    };

    if (settled) {
      this.walletStore.pause();
      this.revealTimer = setTimeout(() => this.release(), REVEAL_TIMEOUT_MS);
    } else {
      this.release();
    }

    this.send({ type: 'round', requestId, round, chips });
  }

  private explain(requestId: string, error: unknown, asking: boolean): void {
    const code = apiErrorCode(error);
    const refused = isRefusal(error);
    const round = apiErrorRound(error);

    this.roundOpen.update((open) =>
      round ? round.state === 'open' : open || !refused || code === 'round_already_open',
    );

    if (asking) {
      this.problem.set(NO_NEWS);
    } else {
      this.problem.set(
        refused ? (API_ERROR_MESSAGES.get(code ?? '') ?? UNEXPLAINED_REFUSAL) : LOST_ANSWER,
      );
    }

    this.send({
      type: 'error',
      requestId,
      code: refused && code ? code : 'unavailable',
      round,
    });
    this.walletStore.resume();
  }

  private release(): void {
    clearTimeout(this.revealTimer);

    if (this.held) {
      this.result.set(this.held.result);
      this.roundOpen.set(this.held.roundOpen);
      this.walletStore.showChips(this.held.chips);
      this.held = null;
    }

    this.walletStore.resume();
  }

  private send(message: FrameMessage): void {
    this.frame()?.nativeElement.contentWindow?.postMessage(
      JSON.stringify({ v: PROTOCOL_VERSION, ...message }),
      environment.gamesUrl,
    );
  }

  private palette(): Palette {
    return readPalette(this.document.documentElement);
  }
}
