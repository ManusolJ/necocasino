import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { SoundStore } from '@core/services/sound-store';
import { ThemeStore } from '@core/services/theme-store';
import { WalletStore } from '@core/services/wallet-store';
import { ME_URL, SessionStore } from '@core/services/session-store';

import type { Round } from '@models/round';
import type { GameDetail } from '@models/game-detail';

import { GameFrame } from './game-frame';

const ROUNDS_URL = `${environment.apiUrl}/api/games/coin_toss/rounds`;
const WALLET_URL = `${environment.apiUrl}/api/wallet`;
const MANIFEST_URL = `${environment.gamesUrl}/player/current.json`;

const GAME = {
  kind: 'coin_toss',
  name: 'Cara o cruz',
  minEntryChips: 100,
  rules: { payoutMultiplier: 1.95 },
} as GameDetail;

const WON = { id: 1, state: 'settled', stakedChips: 100, prizeChips: 195 } as Round;
const LOST = { id: 1, state: 'settled', stakedChips: 100, prizeChips: 0 } as Round;
const STILL_OPEN = { id: 1, state: 'open', stakedChips: 100, prizeChips: null } as Round;

const OPEN = { type: 'open', requestId: 'a-1', entryChips: 100, input: { call: 'heads' } };

const WAIT = { type: 'act', requestId: 'w-1', roundId: 1, seq: 0, action: 'wait', input: {} };
const WAIT_URL = `${environment.apiUrl}/api/rounds/1/actions`;

const CONFLICT = { status: 409, statusText: 'Conflict' };

describe('GameFrame', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<GameFrame>;
  let sent: Record<string, unknown>[];

  beforeEach(() => {
    sent = [];
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.useFakeTimers({
      toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'auth', children: [] }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
  });

  afterEach(() => {
    environment.playerUrl = 'http://localhost:8060/index.html';
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  async function settle(): Promise<void> {
    await Promise.resolve();
    TestBed.tick();
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(GameFrame);
    fixture.componentRef.setInput('game', GAME);
    await settle();
  }

  async function readWallet(chips: number): Promise<void> {
    TestBed.tick();
    const reads = http.match(WALLET_URL).filter(({ cancelled }) => !cancelled);
    expect(reads).toHaveLength(1);
    reads[0].flush({ chips });
    await settle();
  }

  async function play(round: Round | null = null): Promise<void> {
    await render();
    await readWallet(1000);
    http.expectOne(`${ROUNDS_URL}/open`).flush({ round });
    await settle();
    await say({ type: 'ready' });
  }

  function page(): HTMLElement {
    return fixture.nativeElement;
  }

  function game(): Window {
    const frame = page().querySelector('iframe')?.contentWindow as Window;
    vi.spyOn(frame, 'postMessage').mockImplementation(((text: string, origin: string) => {
      expect(origin).toBe(environment.gamesUrl);
      sent.push(JSON.parse(text));
    }) as typeof frame.postMessage);

    return frame;
  }

  async function say(message: object, from: Partial<MessageEventInit> = {}): Promise<void> {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: JSON.stringify({ v: 1, ...message }),
        origin: environment.gamesUrl,
        source: game(),
        ...from,
      }),
    );
    await settle();
  }

  async function answer(respond: (request: TestRequest) => void): Promise<string | null> {
    const request = http.expectOne(ROUNDS_URL);
    respond(request);
    await settle();

    return request.request.headers.get('Idempotency-Key');
  }

  async function pass(milliseconds: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(milliseconds);
    await settle();
  }

  function lose(request: TestRequest): void {
    request.error(new ProgressEvent('error'));
  }

  function needsChips(): boolean {
    return fixture.componentInstance.needsChips();
  }

  function chips(): number | null {
    return TestBed.inject(WalletStore).chips();
  }

  it('should start the game with its round left open once everything is known', async () => {
    await render();
    await say({ type: 'ready' });
    await readWallet(1000);
    expect(sent).toEqual([]);

    http.expectOne(`${ROUNDS_URL}/open`).flush({ round: STILL_OPEN });
    await settle();

    expect(sent).toEqual([
      expect.objectContaining({ v: 1, type: 'init', game: GAME, round: STILL_OPEN, chips: 1000 }),
    ]);
  });

  it('should only listen to the game', async () => {
    await play();

    await say(OPEN, { source: window });
    await say(OPEN, { origin: 'https://example.com' });
    await say({ ...OPEN, v: 2 });
    await say(OPEN, { data: 'not a message' });

    http.expectNone(ROUNDS_URL);
  });

  it('should charge a double tap once', async () => {
    await play();

    await say(OPEN);
    await say({ ...OPEN, requestId: 'a-2' });

    expect(sent.at(-1)).toEqual({ v: 1, type: 'error', requestId: 'a-2', code: 'busy' });
    expect(page().querySelector('[role=alert]')?.textContent).toContain('sigue en marcha');
    const key = await answer((request) => request.flush({ round: WON, chips: 1095 }));

    await say(OPEN);
    expect(await answer((request) => request.flush({ round: WON, chips: 1095 }))).toBe(key);
  });

  it('should not change the balance until the result is on screen', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: WON, chips: 1095 }));

    expect(sent.at(-1)).toEqual({
      v: 1,
      type: 'round',
      requestId: 'a-1',
      round: WON,
      chips: 1095,
    });
    expect(chips()).toBe(1000);

    await say({ type: 'revealed', requestId: 'a-1' });

    expect(chips()).toBe(1095);
    expect(page().querySelector('[aria-live]')?.textContent).toBe('Te llevas 195 fichas.');
    expect(sent.at(-1)).toHaveProperty('type', 'round');
  });

  it('should not let a wallet read give the result away, and read it again afterwards', async () => {
    await play();
    TestBed.inject(WalletStore).reload();
    TestBed.tick();
    const early = http.expectOne(WALLET_URL);

    await say(OPEN);
    await answer((request) => request.flush({ round: WON, chips: 1095 }));
    early.flush({ chips: 1095 });
    await settle();
    expect(chips()).toBe(1000);
    await say({ type: 'revealed', requestId: 'a-1' });

    await readWallet(6095);
    expect(chips()).toBe(6095);
  });

  it('should not wait forever for a game that never shows the result', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: WON, chips: 1095 }));

    await pass(14_999);
    expect(chips()).toBe(1000);
    await pass(1);
    expect(chips()).toBe(1095);
  });

  it('should show at once what an open round has cost', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: STILL_OPEN, chips: 900 }));

    expect(chips()).toBe(900);
  });

  it('should only say the player needs chips once the result and the new balance are known', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: LOST, chips: 99 }));
    expect(needsChips()).toBe(false);

    await say({ type: 'revealed', requestId: 'a-1' });
    expect(needsChips()).toBe(false);

    await readWallet(99);
    expect(needsChips()).toBe(true);

    TestBed.inject(WalletStore).reload();
    await readWallet(100);
    expect(needsChips()).toBe(false);
  });

  it('should say the player needs chips before the game has loaded', async () => {
    await render();
    await readWallet(99);
    expect(needsChips()).toBe(false);

    http.expectOne(`${ROUNDS_URL}/open`).flush({ round: null });
    await settle();
    expect(needsChips()).toBe(true);

    TestBed.inject(WalletStore).reload();
    TestBed.tick();
    expect(needsChips()).toBe(true);
    await readWallet(100);
    expect(needsChips()).toBe(false);
  });

  it('should not say it to a player who left a round open while the game loads', async () => {
    await render();
    await readWallet(0);
    http.expectOne(`${ROUNDS_URL}/open`).flush({ round: STILL_OPEN });
    await settle();

    expect(needsChips()).toBe(false);
  });

  it('should not say the player needs chips while a round is open', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: STILL_OPEN, chips: 0 }));
    await readWallet(0);
    expect(needsChips()).toBe(false);

    await say({ type: 'act', requestId: 'a-2', roundId: 1, seq: 1, action: 'stand', input: {} });
    http
      .expectOne(`${environment.apiUrl}/api/rounds/1/actions`)
      .flush({ error: { code: 'round_settled' }, round: LOST }, CONFLICT);
    await settle();
    await readWallet(0);

    expect(needsChips()).toBe(true);
  });

  it('should not say the player needs chips when a round was left open', async () => {
    await play(STILL_OPEN);
    TestBed.inject(WalletStore).reload();
    await readWallet(0);

    expect(needsChips()).toBe(false);
  });

  it('should not say the player needs chips when a round may be open after a refusal or a loss', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ error: { code: 'round_already_open' } }, CONFLICT));
    await readWallet(50);
    expect(needsChips()).toBe(false);

    await say({ ...OPEN, requestId: 'a-2' });
    await answer((request) => request.flush({ round: LOST, chips: 50 }));
    await say({ type: 'revealed', requestId: 'a-2' });
    await readWallet(50);
    expect(needsChips()).toBe(true);

    await say({ ...OPEN, requestId: 'a-3' });
    await answer(lose);
    await pass(1_000);
    await answer(lose);
    await pass(1_000);
    await answer(lose);
    await readWallet(50);
    expect(needsChips()).toBe(false);
  });

  it('should ask again with the same key when the answer is lost', async () => {
    await play();
    await say(OPEN);
    const first = await answer(lose);
    await pass(1_000);
    const second = await answer((request) => request.flush({ round: WON, chips: 1095 }));

    expect(second).toBe(first);
    expect(sent.at(-1)).toHaveProperty('type', 'round');
  });

  it('should admit it when it never learns what happened, and read the balance again', async () => {
    await play();
    await say(OPEN);
    await answer(lose);
    await pass(1_000);
    await answer(lose);
    await pass(1_000);
    await answer(lose);

    expect(sent.at(-1)).toEqual({ v: 1, type: 'error', requestId: 'a-1', code: 'unavailable' });
    expect(page().querySelector('[role=alert]')?.textContent).toContain(
      'No sabemos si se llegó a jugar la partida.',
    );

    await readWallet(1095);
    expect(sent.at(-1)).toEqual({ v: 1, type: 'chips', chips: 1095 });
  });

  it('should pass a refusal on to the game and say why, without asking again', async () => {
    await play();
    await say(OPEN);
    await answer((request) =>
      request.flush({ error: { code: 'round_settled' }, round: WON }, CONFLICT),
    );
    await pass(5_000);

    http.expectNone(ROUNDS_URL);
    expect(sent.at(-1)).toEqual({
      v: 1,
      type: 'error',
      requestId: 'a-1',
      code: 'round_settled',
      round: WON,
    });
    expect(page().querySelector('[role=alert]')?.textContent).toContain('ya ha terminado');

    await say({ ...OPEN, requestId: 'a-2' });
    expect(page().querySelector('[role=alert]')).toBeNull();
  });

  it('should settle the balance when the player leaves before the result shows', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: WON, chips: 1095 }));
    fixture.destroy();
    expect(chips()).toBe(1095);
  });

  it('should read the balance again when a round ends after the player left', async () => {
    await play();
    await say(OPEN);
    fixture.destroy();
    await readWallet(5900);
    expect(chips()).toBe(5900);

    await answer((request) => request.flush({ round: WON, chips: 900 }));
    expect(chips()).toBe(5900);
    await readWallet(5900);
  });

  it('should not give the balance of one player to the next', async () => {
    await play();
    await say(OPEN);
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    await settle();

    await answer((request) => request.flush({ round: WON, chips: 1095 }));

    expect(chips()).toBeNull();
    expect(sent.at(-1)).toHaveProperty('type', 'init');
  });

  it('should make a move in the round the game names', async () => {
    await play(STILL_OPEN);

    const input = { cards: 2 };
    await say({ type: 'act', requestId: 'a-1', roundId: 7, seq: 3, action: 'draw', input });

    const { request } = http.expectOne(`${environment.apiUrl}/api/rounds/7/actions`);
    expect(request.body).toEqual({ seq: 3, action: 'draw', input });
  });

  it('should not read the wallet or forget a refusal each time a game asks for news', async () => {
    await play(STILL_OPEN);
    await say({ ...WAIT, requestId: 'a-1', action: 'bet' });
    http.expectOne(WAIT_URL).flush({ error: { code: 'insufficient_chips' } }, CONFLICT);
    await settle();
    await readWallet(50);

    await say(WAIT);
    http.expectOne(WAIT_URL).flush({ round: STILL_OPEN, chips: 50 });
    await settle();

    http.expectNone(WALLET_URL);
    expect(page().querySelector('[role=alert]')?.textContent).toContain('No tienes tantas fichas');
  });

  it('should hold the prize when asking for news ends the round', async () => {
    await play(STILL_OPEN);
    await say(WAIT);
    http.expectOne(WAIT_URL).flush({ round: WON, chips: 1195 });
    await settle();
    expect(chips()).toBe(1000);

    await say({ type: 'revealed', requestId: 'w-1' });

    expect(chips()).toBe(1195);
  });

  it('should say that there is no news only until there is', async () => {
    await play(STILL_OPEN);
    await say(WAIT);

    for (let i = 0; i < 3; i++) {
      lose(http.expectOne(WAIT_URL));
      await pass(1_000);
    }

    expect(page().querySelector('[role=alert]')?.textContent).toContain('Seguimos intentándolo');

    await say({ ...WAIT, requestId: 'w-2' });
    http.expectOne(WAIT_URL).flush({ round: STILL_OPEN, chips: 1000 });
    await settle();

    expect(page().querySelector('[role=alert]')).toBeNull();
  });

  it('should start again a game that loads again on its own', async () => {
    await play();
    await say({ type: 'ready' });
    http.expectOne(`${ROUNDS_URL}/open`).flush({ round: STILL_OPEN });
    await settle();

    expect(sent.map(({ type }) => type)).toEqual(['init', 'init']);
    expect(sent.at(-1)).toHaveProperty('round', STILL_OPEN);
  });

  it('should offer to load again a game that breaks, with its round as the API has it', async () => {
    await play();
    await say(OPEN);
    await answer((request) => request.flush({ round: WON, chips: 1095 }));
    await say({ type: 'failed', reason: 'webgl' });
    expect(chips()).toBe(1095);
    expect(page().textContent).toContain('No se pudo cargar el juego.');

    page().querySelector('button')?.click();
    await readWallet(1095);
    expect(page().textContent).not.toContain('No se pudo cargar el juego.');
    await say({ type: 'ready' });
    expect(sent.filter(({ type }) => type === 'init')).toHaveLength(1);
    http.expectOne(`${ROUNDS_URL}/open`).flush({ round: null });
    await settle();

    expect(sent.at(-1)).toMatchObject({ type: 'init', round: null, chips: 1095 });
  });

  it('should react at once when asked to read the open round again', async () => {
    await render();
    await readWallet(1000);
    http.expectOne(`${ROUNDS_URL}/open`).error(new ProgressEvent('error'));
    await settle();
    expect(page().textContent).toContain('No se pudo cargar el juego.');

    page().querySelector('button')?.click();
    await settle();

    expect(page().querySelector('iframe')).not.toBeNull();
  });

  it('should give up on a game that never starts', async () => {
    await render();
    await pass(60_000);

    expect(page().textContent).toContain('No se pudo cargar el juego.');
  });

  it('should tell the game when the theme changes, without loading it again', async () => {
    await play();
    const frame = page().querySelector('iframe');

    TestBed.inject(ThemeStore).toggle();
    await settle();

    expect(sent.at(-1)).toMatchObject({ type: 'theme', theme: 'light' });
    expect(page().querySelector('iframe')).toBe(frame);
    expect(frame?.src).toContain('theme=dark');
  });

  it('should give the game its volume, and each change after that', async () => {
    const sound = TestBed.inject(SoundStore);
    sound.keep(40);
    await play();
    expect(sent).toEqual([expect.objectContaining({ type: 'init', volume: 0.4 })]);

    sound.toggle();
    await settle();
    expect(sent.at(-1)).toEqual({ v: 1, type: 'volume', volume: 0 });

    sound.toggle();
    await settle();
    expect(sent.at(-1)).toEqual({ v: 1, type: 'volume', volume: 0.4 });
  });

  it('should load the build the games host names', async () => {
    environment.playerUrl = '';
    await render();
    http.expectOne(MANIFEST_URL).flush({ version: 'v1.2.0', protocol: 1 });
    await settle();

    expect(page().querySelector('iframe')?.src).toBe(
      `${environment.gamesUrl}/player/v1.2.0/index.html#game=coin_toss&theme=dark`,
    );
  });

  it('should not load a build that speaks another protocol', async () => {
    environment.playerUrl = '';
    await render();
    http.expectOne(MANIFEST_URL).flush({ version: 'v2.0.0', protocol: 2 });
    await settle();

    expect(page().querySelector('iframe')).toBeNull();
    expect(page().textContent).toContain('Este juego no está disponible ahora mismo.');
  });
});
