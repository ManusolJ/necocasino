import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { ME_URL } from '@core/services/session-store';
import { NavigationStore } from '@core/services/navigation-store';

import { App } from './app';
import { routes } from './app.routes';

const API = `${environment.apiUrl}/api`;

const COIN_TOSS = {
  kind: 'coin_toss',
  name: 'Cara o cruz',
  description: 'Elige un lado.',
  type: 'chance',
  risk: 'medium',
  players: { min: 1, max: 1 },
  minEntryChips: 100,
  maxEntryChips: 50000,
};

describe('App', () => {
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    page.remove();
    vi.unstubAllGlobals();
  });

  function render() {
    const fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    document.body.append(page);
    fixture.detectChanges();

    const asked = (url: string): Promise<TestRequest> =>
      vi.waitFor(() => {
        fixture.detectChanges();

        return http.expectOne(url);
      });

    return { asked, fixture };
  }

  it('should say it is loading until the login page opens', async () => {
    const { fixture } = render();
    expect(page.querySelector('[role=status]')?.textContent).toBe('Cargando...');

    await TestBed.inject(Router).navigateByUrl('/auth');
    await fixture.whenStable();

    expect(page.querySelector('[role=status]')).toBeNull();
    expect(page.querySelector('h1')?.textContent).toContain('Entra en el casino de Necoarc');
  });

  it('should offer to try again when a page cannot be opened', () => {
    const { fixture } = render();
    const store = TestBed.inject(NavigationStore);
    const retry = vi.spyOn(store, 'retry').mockImplementation(() => {});

    store.recover({ url: '/wallet', error: new Error('boom') } as never);
    fixture.detectChanges();

    expect(page.querySelector('[role=status]')).toBeNull();
    expect(page.querySelector('[role=alert]')?.textContent).toContain('No se pudo abrir la página');
    page.querySelector<HTMLElement>('[role=alert] button')?.click();
    expect(retry).toHaveBeenCalled();
  });

  it('should take a player from the session to a round and its new balance', async () => {
    const { asked, fixture } = render();
    const say = async (message: object) => {
      const source = page.querySelector('iframe')?.contentWindow;
      const data = JSON.stringify({ v: 1, ...message });
      window.dispatchEvent(
        new MessageEvent('message', { data, source, origin: environment.gamesUrl }),
      );
      await Promise.resolve();
      fixture.detectChanges();
    };
    const balance = () => page.querySelector('header a[href="/wallet"]')?.textContent;

    const opened = TestBed.inject(Router).navigateByUrl('/games/coin_toss');
    (await asked(ME_URL)).flush({ user: {}, guild: {}, admin: false });
    await opened;
    (await asked(`${API}/wallet`)).flush({ chips: 1000 });
    (await asked(`${API}/games/coin_toss`)).flush(COIN_TOSS);
    (await asked(`${API}/games/coin_toss/rounds/open`)).flush({ round: null });
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(page.querySelector('iframe')).not.toBeNull();
    });
    expect(balance()).toContain('1.000');

    await say({ type: 'ready' });
    await say({ type: 'open', requestId: 'a-1', entryChips: 100, input: { call: 'heads' } });
    (await asked(`${API}/games/coin_toss/rounds`)).flush({
      round: { id: 1, state: 'settled', stakedChips: 100, prizeChips: 195 },
      chips: 1095,
    });
    await say({ type: 'revealed', requestId: 'a-1' });

    fixture.detectChanges();
    expect(balance()).toContain('1.095');
    expect(page.textContent).toContain('Te llevas 195 fichas.');
  });
});
