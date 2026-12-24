import type { ComponentFixture } from '@angular/core/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { ME_URL, SessionStore } from '@core/services/session-store';

import { Home } from './home';

const FAVORITES = 'favorites=1&limit=6';
const NEWEST = 'sort=newest&limit=6';
const POPULAR = 'sort=liked&limit=6';
const SINGLE = 'mode=single&featured=1&limit=6';
const MULTI = 'mode=multi&featured=1&limit=6';

describe('Home', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    fixture = TestBed.createComponent(Home);
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    fixture.detectChanges();
  });

  afterEach(() => page.remove());

  function asked(query: string) {
    return http.expectOne((request) => request.params.toString() === query);
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  async function answer(query: string, ...kinds: string[]): Promise<void> {
    asked(query).flush({
      games: kinds.map((kind) => ({ kind, name: kind, players: { min: 1, max: 1 } })),
    });
    await settle();
  }

  async function fail(...queries: string[]): Promise<void> {
    queries.forEach((query) => asked(query).error(new ProgressEvent('error')));
    await settle();
  }

  async function answerWallet(chips: number, gift = false): Promise<void> {
    http
      .expectOne(`${environment.apiUrl}/api/wallet`)
      .flush({ chips, dailyGift: { giftChips: 1000, available: gift } });
    await settle();
  }

  async function answerThreeGames(...favorites: string[]): Promise<void> {
    await answer(FAVORITES, ...favorites);
    await answer(NEWEST, 'blackjack', 'dice', 'coin');
    await answer(POPULAR, 'coin', 'dice', 'blackjack');
    await answer(SINGLE, 'blackjack', 'coin', 'dice');
    await answer(MULTI);
  }

  function headings(): (string | undefined)[] {
    return [...page.querySelectorAll('h2')].map((heading) => heading.textContent?.trim());
  }

  function primary(): string | null | undefined {
    return page.querySelector('a[appButtonLink]')?.getAttribute('href');
  }

  function retry(): HTMLButtonElement | null {
    return page.querySelector('app-state-message button');
  }

  it('should lead with the most liked game and show each game once', async () => {
    await answerWallet(12_500);
    await answerThreeGames();

    expect(headings()).toEqual(['coin', 'Novedades']);
    expect(primary()).toBe('/games/coin');
    expect(page.querySelectorAll('app-game-card').length).toBe(3);
    expect(page.textContent).toContain('Toca el corazón');
  });

  it('should lead with a favourite before anything else', async () => {
    await answerWallet(12_500);
    await answerThreeGames('dice');

    expect(primary()).toBe('/games/dice');
    expect(page.textContent).not.toContain('Toca el corazón');
  });

  it('should offer the gift first, and still the game to who has chips left', async () => {
    await answerWallet(500, true);
    await answerThreeGames();

    expect(page.textContent).toContain('Llévate 1.000 gratis');
    expect(primary()).toBe('/wallet');
    expect(page.querySelector('app-lead-panel a[href="/games/coin"]')).not.toBeNull();
  });

  it('should offer the game to who has few chips and no gift', async () => {
    await answerWallet(900);
    await answerThreeGames();

    expect(primary()).toBe('/games/coin');
  });

  it('should lead to the wallet without chips or gift', async () => {
    await answerWallet(0);
    await answerThreeGames();

    expect(headings()[0]).toBe('No te quedan fichas');
    expect(primary()).toBe('/wallet');
  });

  it('should offer the game when the wallet cannot be read', async () => {
    http.expectOne(`${environment.apiUrl}/api/wallet`).error(new ProgressEvent('error'));
    await answerThreeGames();

    expect(primary()).toBe('/games/coin');
  });

  it('should not lead anywhere until the wallet and the games are known', async () => {
    await answerThreeGames();
    expect(primary()).toBeUndefined();

    await answerWallet(0);
    expect(primary()).toBe('/wallet');
  });

  it('should ask once to try again, keep the button meanwhile, and read only what failed', async () => {
    await answerWallet(12_500);
    await answer(NEWEST, 'dice');
    await fail(FAVORITES, POPULAR, SINGLE, MULTI);
    expect(page.querySelectorAll('app-state-message').length).toBe(1);
    expect(page.querySelector('[aria-live]')?.textContent).toContain('No se pudieron cargar');
    expect(headings()).toEqual(['Novedades']);

    const button = retry();
    button?.focus();
    button?.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(button);
    expect(button?.getAttribute('aria-disabled')).toBe('true');
    http.expectNone((request) => request.params.toString() === NEWEST);

    await answer(FAVORITES);
    await answer(POPULAR, 'dice');
    await answer(SINGLE, 'dice');
    await answer(MULTI);
    expect(retry()).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it('should not say it failed while the first answers are still on their way', async () => {
    await answerWallet(12_500);
    await fail(FAVORITES);
    expect(retry()).toBeNull();

    await answer(NEWEST, 'dice');
    await fail(POPULAR, SINGLE, MULTI);
    expect(retry()?.getAttribute('aria-disabled')).toBeNull();
  });

  it('should keep the game on offer while a wallet that failed is read again', async () => {
    const wallet = `${environment.apiUrl}/api/wallet`;
    http.expectOne(wallet).error(new ProgressEvent('error'));
    await answerThreeGames();

    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
    http.expectOne(wallet);
    expect(primary()).toBe('/games/coin');
  });

  it('should say when there are no games', async () => {
    await answerWallet(12_500);
    for (const query of [FAVORITES, NEWEST, POPULAR, SINGLE, MULTI]) {
      await answer(query);
    }

    expect(page.querySelector('app-state-message')?.textContent).toContain('Todavía no hay juegos');
    expect(page.querySelector('[aria-live]')?.textContent).toContain('Todavía no hay juegos');
    expect(primary()).toBeUndefined();
  });
});
