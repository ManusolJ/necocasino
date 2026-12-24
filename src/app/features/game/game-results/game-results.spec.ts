import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { WalletStore } from '@core/services/wallet-store';
import { ME_URL, SessionStore } from '@core/services/session-store';

import { GameResults } from './game-results';

const STATS_URL = `${environment.apiUrl}/api/stats`;
const WALLET_URL = `${environment.apiUrl}/api/wallet`;

const DICE = { kind: 'dice', name: 'Dados', wins: 9, losses: 1, pushes: 0 };

describe('GameResults', () => {
  let http: HttpTestingController;
  let walletStore: WalletStore;
  let fixture: ComponentFixture<GameResults>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
    walletStore = TestBed.inject(WalletStore);
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    fixture = TestBed.createComponent(GameResults);
    fixture.componentRef.setInput('kind', 'coin_toss');
    TestBed.tick();
  });

  async function answer(respond: (request: TestRequest) => void): Promise<void> {
    respond(http.expectOne(STATS_URL));
    http.expectOne(WALLET_URL).flush({ chips: 1000 });
    await fixture.whenStable();
  }

  function readStats(wins: number, losses: number, pushes = 0): Promise<void> {
    const coinToss = { kind: 'coin_toss', name: 'Cara o cruz', wins, losses, pushes };

    return answer((request) => request.flush({ games: [DICE, coinToss] }));
  }

  function text(): string {
    return fixture.nativeElement.textContent.replace(/\s+/g, ' ');
  }

  it('should show how the rounds of its game ended', async () => {
    await readStats(31, 19, 1);

    expect(text()).toContain('62 % ganadas');
    expect(text()).toContain('31 ganadas, 19 perdidas y 1 empatada.');
  });

  it('should not make up a ratio out of pushes alone', async () => {
    await readStats(0, 0, 2);

    expect(text()).not.toContain('%');
    expect(text()).toContain('2 empatadas');
  });

  it('should say so when the player has not played this game', async () => {
    await answer((request) => request.flush({ games: [DICE] }));

    expect(text()).toContain('Todavía no has terminado ninguna partida.');
  });

  it('should not give a round away, keeping the results on screen until it is revealed', async () => {
    await readStats(1, 1);
    walletStore.reload();
    TestBed.tick();
    const late = http.expectOne(STATS_URL);
    http.expectOne(WALLET_URL);

    walletStore.pause();
    TestBed.tick();
    late.flush({
      games: [{ kind: 'coin_toss', name: 'Cara o cruz', wins: 2, losses: 1, pushes: 0 }],
    });
    await Promise.resolve();
    TestBed.tick();
    expect(text()).toContain('50 % ganadas');

    walletStore.resume();
    TestBed.tick();
    await readStats(3, 1);
    expect(text()).toContain('75 % ganadas');
  });

  it('should leave the game alone when the results cannot be read', async () => {
    await answer((request) => request.error(new ProgressEvent('error')));

    expect(text()).toBe('');
  });
});
