import type { ComponentFixture } from '@angular/core/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { input, signal, Component, forwardRef } from '@angular/core';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { ME_URL, SessionStore } from '@core/services/session-store';

import { Game } from './game';
import { GameFrame } from './game-frame/game-frame';

const GAME_URL = `${environment.apiUrl}/api/games/coin_toss`;
const STATS_URL = `${environment.apiUrl}/api/stats`;
const WALLET_URL = `${environment.apiUrl}/api/wallet`;

@Component({
  selector: 'app-game-frame',
  template: '',
  providers: [{ provide: GameFrame, useExisting: forwardRef(() => BrokePlayerFrame) }],
})
class BrokePlayerFrame {
  readonly game = input.required();

  readonly needsChips = signal(true);
}

describe('Game', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<Game>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.overrideComponent(Game, {
      remove: { imports: [GameFrame] },
      add: { imports: [BrokePlayerFrame] },
    });

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Game);
    fixture.componentRef.setInput('kind', 'coin_toss');
    TestBed.tick();
  });

  function text(): string {
    return fixture.nativeElement.textContent;
  }

  it('should name the page after the game', async () => {
    http.expectOne(GAME_URL).flush({
      kind: 'coin_toss',
      name: 'Cara o cruz',
      type: 'chance',
      risk: 'medium',
      players: { min: 1, max: 1 },
      minEntryChips: 100,
      maxEntryChips: 50000,
    });
    await vi.waitFor(() =>
      expect(TestBed.inject(Title).getTitle()).toBe('Cara o cruz - Necocasino'),
    );
    TestBed.tick();

    expect(text()).toContain('Azar - Riesgo medio - 1 jugador');
    expect(text()).toContain('100 - 50.000 fichas');
  });

  it('should send a player without chips to the wallet, and offer the gift only while it is there', async () => {
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    TestBed.tick();
    http.expectOne(GAME_URL).flush({ kind: 'coin_toss', players: { min: 1, max: 1 } });
    http.expectOne(WALLET_URL).flush({ dailyGift: { giftChips: 1000, available: true } });
    await vi.waitFor(() => {
      TestBed.tick();
      http.expectOne(STATS_URL).flush({ games: [] });
    });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('a[href="/wallet"]')).not.toBeNull();
    expect(text()).toContain('Neco-Arc te da 1.000 gratis en tu cartera.');

    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.tick();
    http.expectOne(WALLET_URL).flush({ dailyGift: { giftChips: 1000, available: false } });
    http.expectOne(STATS_URL).flush({ games: [] });
    await fixture.whenStable();

    expect(text()).toContain('Mira en tu cartera cómo conseguir más.');
  });

  it('should tell a game that does not exist from one that did not load', async () => {
    http
      .expectOne(GAME_URL)
      .flush({ error: { code: 'game_not_found' } }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(text()).toContain('Este juego no existe');

    fixture.componentRef.setInput('kind', 'dice');
    TestBed.tick();
    http.expectOne(`${environment.apiUrl}/api/games/dice`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    expect(text()).toContain('No se pudo cargar el juego.');
  });
});
