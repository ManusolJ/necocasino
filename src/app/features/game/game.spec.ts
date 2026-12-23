import type { ComponentFixture } from '@angular/core/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { Game } from './game';

const GAME_URL = `${environment.apiUrl}/api/games/coin_toss`;

describe('Game', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<Game>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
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
