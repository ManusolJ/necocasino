import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { ME_URL, SessionStore } from '@core/services/session-store';

import type { ListedGame } from '@models/listed-game';

import { GameCard } from './game-card';

const LIKE_URL = `${environment.apiUrl}/api/games/coin_toss/like`;

const GAME: ListedGame = {
  kind: 'coin_toss',
  name: 'Cara o cruz',
  shortDescription: '',
  addedAt: '2026-12-23T00:00:00Z',
  risk: 'medium',
  players: { min: 1, max: 1 },
  featured: true,
  liked: false,
  likeCount: 7,
  requestedAt: 0,
};

describe('GameCard', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'auth', children: [] }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
  });

  function render(): ComponentFixture<GameCard> {
    const fixture = TestBed.createComponent(GameCard);
    fixture.componentRef.setInput('game', GAME);
    fixture.detectChanges();

    return fixture;
  }

  function heart(fixture: ComponentFixture<GameCard>): HTMLButtonElement {
    fixture.detectChanges();

    return fixture.nativeElement.querySelector('button');
  }

  function shown(fixture: ComponentFixture<GameCard>): string {
    const button = heart(fixture);

    return `${button.getAttribute('aria-pressed')} ${button.querySelector('.tabular-nums')?.textContent}`;
  }

  function press(fixture: ComponentFixture<GameCard>): TestRequest {
    heart(fixture).click();

    return http.expectOne(LIKE_URL);
  }

  it('should lead to its game', () => {
    expect(render().nativeElement.querySelector('a').getAttribute('href')).toBe('/games/coin_toss');
  });

  it('should show the answer on every card of the game, and take the like back', () => {
    const card = render();
    const other = render();

    const like = press(card);
    expect(like.request.method).toBe('PUT');
    expect(shown(card)).toBe('false 7');
    like.flush({ kind: 'coin_toss', liked: true, likeCount: 8 });

    expect(shown(card)).toBe('true 8');
    expect(shown(other)).toBe('true 8');
    expect(press(other).request.method).toBe('DELETE');
  });

  it('should not send a second change while the first is on its way', () => {
    const card = render();
    const like = press(card);

    heart(card).click();
    http.expectNone((request) => request.url === LIKE_URL);

    like.error(new ProgressEvent('error'));
    press(card);
  });

  it('should say when a like was not saved, only where it was pressed, until it is', () => {
    const card = render();
    const other = render();

    press(card).error(new ProgressEvent('error'));
    expect(shown(card)).toBe('false 7');
    other.detectChanges();
    expect(card.nativeElement.querySelector('[role=alert]')).not.toBeNull();
    expect(other.nativeElement.querySelector('[role=alert]')).toBeNull();

    press(card).flush({ kind: 'coin_toss', liked: true, likeCount: 8 });
    card.detectChanges();
    expect(card.nativeElement.querySelector('[role=alert]')).toBeNull();
  });

  it('should believe a list asked for after the like was answered', () => {
    const card = render();
    press(card).flush({ kind: 'coin_toss', liked: true, likeCount: 8 });
    press(card).error(new ProgressEvent('error'));

    card.componentRef.setInput('game', { ...GAME, likeCount: 20, requestedAt: Infinity });

    expect(shown(card)).toBe('false 20');
    expect(card.nativeElement.querySelector('[role=alert]')).toBeNull();
  });

  it('should not carry the likes of one player over to another', () => {
    const session = TestBed.inject(SessionStore);
    const card = render();
    press(card).flush({ kind: 'coin_toss', liked: true, likeCount: 8 });
    const late = press(card);

    session.load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    late.flush({ kind: 'coin_toss', liked: true, likeCount: 99 });

    expect(shown(card)).toBe('false 7');
  });
});
