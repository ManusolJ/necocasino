import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { Leaderboard } from './leaderboard';

const GAMES_URL = `${environment.apiUrl}/api/games`;
const BOARD_URL = `${environment.apiUrl}/api/leaderboards`;

const GAMES = [
  { kind: 'blackjack', name: 'Blackjack', risk: 'medium' },
  { kind: 'dice', name: 'Dados', risk: 'variable' },
];

const FIRST = {
  rank: 1,
  displayName: 'Manu',
  avatarUrl: '',
  wins: 31,
  losses: 19,
  stakedChips: 8400,
  me: false,
};

const BOARD = {
  resetsAt: '2026-12-27T23:00:00Z',
  minRounds: 20,
  entries: [FIRST],
  me: null,
};

describe('Leaderboard', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  async function open(url: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'leaderboard', component: Leaderboard }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    page = harness.routeNativeElement as HTMLElement;
    http.expectOne(GAMES_URL).flush({ games: GAMES });
  }

  function asked(query: string): Promise<TestRequest> {
    return vi.waitFor(() => {
      harness.detectChanges();

      return http.expectOne(
        (request) => request.url === BOARD_URL && request.params.toString() === query,
      );
    });
  }

  async function answer(query: string, board: object): Promise<void> {
    (await asked(query)).flush({ ...BOARD, ...board });
    await harness.fixture.whenStable();
  }

  function click(name: string): void {
    const buttons = [...page.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.trim() === name)?.click();
  }

  function text(): string {
    return (page.textContent ?? '').replace(/\s+/g, ' ');
  }

  it('should go from the general ratio to the chips and to one game', async () => {
    await open('/leaderboard');
    await answer('', {});
    expect(text()).toContain('31 de 50 partidas');
    expect(text()).toContain('62 %');

    click('Fichas apostadas');
    await answer('by=chips', {});
    expect(text()).toContain('8.400 fichas');
    expect(text()).not.toContain('62 %');

    click('Blackjack');
    await answer('game=blackjack', {});
    expect(text()).not.toContain('50 % de probabilidad o menos');

    click('Dados');
    await answer('game=dice', {});
    expect(TestBed.inject(Router).url).toBe('/leaderboard?game=dice');
    expect(text()).toContain(
      'En Dados solo cuentan las apuestas con un 50 % de probabilidad o menos',
    );
    expect(text()).not.toContain('Fichas apostadas');
  });

  it.each([
    [null, 'Todavía no has jugado esta semana.'],
    [{ rank: null, wins: 10, losses: 9, stakedChips: 100 }, 'Te falta 1 partida para entrar'],
    [
      { rank: 14, wins: 10, losses: 30, stakedChips: 100 },
      'Puesto 14 25 % de victorias, 10 de 40 partidas',
    ],
  ])('should tell the player where they stand', async (me, message) => {
    await open('/leaderboard');

    await answer('', { me });

    expect(text()).toContain(message);
  });

  it('should keep one ranking whole until the next one is there', async () => {
    await open('/leaderboard');
    await answer('', {});

    click('Blackjack');
    const next = await asked('game=blackjack');
    expect(page.querySelector('#standings')?.textContent).toBe('General');
    expect(text()).toContain('62 %');

    next.flush({ ...BOARD, entries: [{ ...FIRST, displayName: 'Neco' }] });
    await harness.fixture.whenStable();
    expect(page.querySelector('#standings')?.textContent).toBe('Blackjack');
    expect(text()).toContain('Neco');
  });

  it('should mark the player on the list', async () => {
    await open('/leaderboard');

    await answer('', {
      entries: [{ ...FIRST, me: true }],
      me: { rank: 1, wins: 31, losses: 19, stakedChips: 8400 },
    });

    expect(page.querySelector('[aria-current]')?.textContent).toContain('Tú');
    expect(text()).toContain('Puesto 1 62 % de victorias');
  });

  it('should read the ranking again when the player comes back to the tab', async () => {
    await open('/leaderboard');
    await answer('', {});

    document.dispatchEvent(new Event('visibilitychange'));
    await answer('', { entries: [{ ...FIRST, displayName: 'Neco' }] });

    expect(text()).toContain('Neco');
  });

  it.each<[DocumentVisibilityState, number]>([
    ['visible', 1],
    ['hidden', 0],
  ])(
    'should start the new week by itself only where it is seen (%s)',
    async (visibility, asked) => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
      vi.useFakeTimers({
        now: new Date('2026-12-27T22:59:00Z'),
        toFake: ['Date', 'setTimeout', 'clearTimeout'],
      });
      try {
        await open('/leaderboard');
        http.expectOne(BOARD_URL).flush({ ...BOARD, entries: [FIRST] });
        await Promise.resolve();
        TestBed.tick();

        vi.advanceTimersByTime(59_000);
        TestBed.tick();
        http.expectNone(BOARD_URL);
        vi.advanceTimersByTime(1000);
        TestBed.tick();

        expect(http.match(BOARD_URL).length).toBe(asked);
      } finally {
        vi.useRealTimers();
        vi.restoreAllMocks();
      }
    },
  );

  it('should tell a game that does not exist from a ranking that did not load', async () => {
    await open('/leaderboard?game=coin');
    (await asked('game=coin')).flush(
      { error: { code: 'game_not_found' } },
      { status: 404, statusText: 'Not Found' },
    );
    await harness.fixture.whenStable();
    expect(text()).toContain('Este juego no existe');

    click('Ver el ranking general');
    expect(document.activeElement).toBe(page.querySelector('h1'));
    (await asked('')).error(new ProgressEvent('error'));
    await harness.fixture.whenStable();
    expect(page.querySelector('[aria-live]')?.textContent).toContain('No se pudo cargar');

    click('Reintentar');
    await answer('', {});
    expect(text()).toContain('31 de 50 partidas');
  });
});
