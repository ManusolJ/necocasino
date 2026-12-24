import type { TestRequest } from '@angular/common/http/testing';

import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { Router, provideRouter, NavigationStart } from '@angular/router';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { Library } from './library';

describe('Library', () => {
  let page: HTMLElement;
  let location: Location;
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  async function open(url: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'library', component: Library },
          {
            path: 'slow',
            children: [],
            resolve: { page: () => new Promise((resolve) => setTimeout(resolve, 500)) },
          },
        ]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    location = TestBed.inject(Location);
    TestBed.inject(Router).setUpLocationChangeListener();
    harness = await RouterTestingHarness.create(url);
    page = harness.routeNativeElement as HTMLElement;
  }

  function asked(query: string): Promise<TestRequest> {
    return vi.waitFor(() => {
      harness.detectChanges();

      return http.expectOne((request) => request.params.toString() === query);
    });
  }

  async function answer(query: string, ...names: string[]): Promise<void> {
    (await asked(query)).flush({
      games: names.map((name) => ({ kind: name, name, players: { min: 1, max: 1 } })),
    });
    await harness.fixture.whenStable();
  }

  function searchBox(): HTMLInputElement {
    return page.querySelector('input') as HTMLInputElement;
  }

  function type(text: string): void {
    searchBox().value = text;
    searchBox().dispatchEvent(new Event('input'));
  }

  function click(name: string): void {
    const buttons = [...page.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.trim() === name)?.click();
  }

  function names(): string[] {
    return [...page.querySelectorAll('h3')].map((name) => name.textContent?.trim() ?? '');
  }

  it('should start from the filters in the address', async () => {
    await open('/library?mode=multi&players=5%2B&sort=liked');

    await answer('mode=multi&players=5%2B&sort=liked', 'Póker');

    expect(names()).toEqual(['Póker']);
    expect(page.textContent).toContain('1 juego');
    expect(page.querySelector('select')?.selectedOptions[0].textContent).toContain('populares');
  });

  it('should search once the typing pauses, keeping what is typed and the list meanwhile', async () => {
    await open('/library');
    await answer('', 'Cara o cruz', 'Dados');

    type('ca');
    await harness.fixture.whenStable();
    http.expectNone(() => true);
    type('cara ');
    const search = await asked('q=cara');
    expect(names()).toEqual(['Cara o cruz', 'Dados']);
    expect(searchBox().value).toBe('cara ');

    type('cara o');
    search.flush({ games: [] });
    await answer('q=cara%20o', 'Cara o cruz');

    expect(searchBox().value).toBe('cara o');
    expect(names()).toEqual(['Cara o cruz']);
  });

  it('should go back over a whole search at once', async () => {
    await open('/library');
    await answer('', 'Dados');
    click('Multijugador');
    await answer('mode=multi');
    type('da');
    await answer('q=da&mode=multi');
    type('dados');
    await answer('q=dados&mode=multi');

    location.back();
    await answer('', 'Dados');

    expect(searchBox().value).toBe('');
  });

  it('should show at once the list it had when the player comes back', async () => {
    await open('/library');
    await answer('', 'Dados');

    await harness.navigateByUrl('/slow');
    await harness.navigateByUrl('/library');
    page = harness.routeNativeElement as HTMLElement;
    expect(names()).toEqual(['Dados']);

    await answer('', 'Dados', 'Póker');
    expect(names()).toEqual(['Dados', 'Póker']);
  });

  it('should not hold back a player who leaves while typing', async () => {
    await open('/library');
    await answer('');

    type('da');
    const left = TestBed.inject(Router).navigateByUrl('/slow');

    expect(await left).toBe(true);
    expect(location.path()).toBe('/slow');
  });

  it('should not lose a letter typed while the address changes', async () => {
    await open('/library');
    await answer('');
    const typing = TestBed.inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        typing.unsubscribe();
        type('dado');
      }
    });

    type('dad');
    await answer('q=dad');

    expect(searchBox().value).toBe('dado');
    await answer('q=dado');
  });

  it('should not bring back a search still being typed when the filters go', async () => {
    await open('/library?q=zzz');
    await answer('q=zzz');

    type('zzz y');
    click('Quitar filtros');
    await answer('', 'Dados');
    await new Promise((resolve) => setTimeout(resolve, 350));
    await harness.fixture.whenStable();

    expect(searchBox().value).toBe('');
    http.expectNone(() => true);
  });

  it('should let a number of players be picked and unpicked', async () => {
    await open('/library?mode=multi');
    await answer('mode=multi');

    click('2');
    await answer('mode=multi&players=2');
    click('2');

    await answer('mode=multi');
  });

  it.each([
    ['favorites=1', 'Todavía no tienes favoritos'],
    ['mode=multi', 'Aún no hay juegos multijugador'],
    ['mode=multi&players=2', 'Ningún juego coincide'],
    ['mode=multi&favorites=1', 'Ningún juego coincide'],
    ['q=zzz&favorites=1', 'Ningún juego coincide'],
    ['q=zzz&mode=multi', 'Ningún juego coincide'],
  ])('should explain why %s finds nothing', async (query, heading) => {
    await open(`/library?${query}`);

    await answer(query);

    expect(page.querySelector('app-state-message h2')?.textContent).toBe(heading);
  });

  it('should not explain an empty list with filters it was not read with', async () => {
    await open('/library?mode=multi');
    await answer('mode=multi');

    click('Todos');
    await asked('');

    expect(page.textContent).toContain('Cargando juegos...');
  });

  it('should offer to try again when the games cannot be read', async () => {
    await open('/library');
    (await asked('')).error(new ProgressEvent('error'));
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(page.textContent).toContain('No se pudieron cargar los juegos.');
    });

    expect(page.querySelector('[aria-live]')?.textContent).toContain('No se pudieron cargar');

    click('Reintentar');
    harness.detectChanges();
    expect(page.textContent).toContain('Cargando juegos...');

    await answer('', 'Dados');
    expect(names()).toEqual(['Dados']);
  });
});
