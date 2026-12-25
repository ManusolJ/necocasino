import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { FarmSounds } from '@core/services/farm-sounds';
import { ME_URL, SessionStore } from '@core/services/session-store';

import type { FarmItem } from '@models/farm-item';
import type { FarmPlot } from '@models/farm-plot';
import type { Farm as FarmState } from '@models/farm';
import type { FarmResponse } from '@models/farm-response';

import { Farm } from './farm';

const FARM_URL = `${environment.apiUrl}/api/farm`;
const WALLET_URL = `${environment.apiUrl}/api/wallet`;

const NOW = '2026-12-23T12:00:00Z';

const PRICES: Record<FarmItem, number> = {
  milk: 20,
  pepsi: 30,
  brick: 5,
  cheese: 45,
  monster: 80,
  pilk: 75,
  nachos: 115,
  shake: 150,
  lobotomy: 260,
};

function empty(plot: number): FarmPlot {
  return { plot, crop: null, plantedAt: null, readyAt: null };
}

function growing(plot: number, readyAt: string): FarmPlot {
  return { plot, crop: 'milk', plantedAt: '2026-12-23T11:30:00Z', readyAt };
}

function farmWith(changes: Partial<FarmState>, amounts: Partial<Record<FarmItem, number>> = {}) {
  const farm: FarmState = {
    now: NOW,
    friday: false,
    plots: [1, 2, 3, 4].map(empty),
    crops: [
      { item: 'milk', minutes: 60, minPlots: 4 },
      { item: 'pepsi', minutes: 120, minPlots: 4 },
      { item: 'cheese', minutes: 240, minPlots: 6 },
    ],
    items: (Object.keys(PRICES) as FarmItem[]).map((item) => ({
      item,
      amount: amounts[item] ?? 0,
      chips: PRICES[item],
    })),
    recipes: [{ item: 'pilk', ingredients: ['pepsi', 'milk'] }],
    expansion: { chips: 500, bricks: 2, hours: 1 },
    buildingEndsAt: null,
    visit: { available: false, streak: 1, bricks: 1, chips: [50, 75, 100] },
    market: { limitChips: 2000, remainingChips: 2000, resetsAt: '2026-12-23T23:00:00Z' },
    ...changes,
  };

  return farm;
}

describe('Farm', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<Farm>;
  let play: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers({
      now: new Date(NOW),
      toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    });
    play = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: FarmSounds, useValue: { play, hush: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.useRealTimers());

  async function open(farm: FarmState, chips = 0): Promise<void> {
    TestBed.inject(SessionStore).load().subscribe();
    http.expectOne(ME_URL).flush({ user: {}, guild: {} });
    fixture = TestBed.createComponent(Farm);
    page = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(WALLET_URL).flush({ chips });
    http.expectOne(FARM_URL).flush(farm);
    await settle();
  }

  async function settle(): Promise<void> {
    await Promise.resolve();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
  }

  function pass(seconds: number): void {
    vi.advanceTimersByTime(seconds * 1_000);
    fixture.detectChanges();
  }

  function button(name: string): HTMLButtonElement {
    const found = [...page.querySelectorAll('button')].find((candidate) =>
      (candidate.ariaLabel ?? candidate.textContent)?.trim().startsWith(name),
    );

    if (!found) {
      throw new Error(`No button called ${name}`);
    }

    return found;
  }

  async function press(name: string, action: string): Promise<TestRequest> {
    button(name).click();
    await settle();

    return http.expectOne(`${FARM_URL}/${action}`);
  }

  async function answer(request: TestRequest, response: Partial<FarmResponse>): Promise<void> {
    request.flush({ chips: 0, chipsDelta: 0, gained: [], doubled: [], ...response });
    await settle();
  }

  function speech(): string {
    return page.querySelector('app-neco p')?.textContent?.trim() ?? '';
  }

  it('should plant the chosen seed in the plot that is pressed', async () => {
    await open(farmWith({}));
    button('Pepsi').click();
    await settle();

    const request = await press('Parcela 2, vacía. Plantar Pepsi', 'plant');
    expect(request.request.body).toEqual({ crop: 'pepsi', plots: [2] });
    await answer(request, {
      farm: farmWith({ plots: [empty(1), growing(2, '2026-12-23T14:00:00Z')] }),
    });

    expect(speech()).toContain('2 h');
    expect(play).toHaveBeenCalledWith('plant');
  });

  it('should plant every empty plot at once', async () => {
    await open(farmWith({}));

    const request = await press('Plantar Leche en todo', 'plant');

    expect(request.request.body).toEqual({ crop: 'milk', plots: [1, 2, 3, 4] });
  });

  it('should not let a small farm choose a crop it has not unlocked', async () => {
    await open(farmWith({}));

    button('???').click();
    await settle();

    expect(button('???').ariaPressed).toBe('false');
    expect(page.textContent).toContain('6 parcelas');
  });

  it('should let a crop be harvested as soon as its time passes', async () => {
    await open(farmWith({ plots: [growing(1, '2026-12-23T12:00:10Z')] }));
    button('Parcela 1, Leche. Falta 10 s').click();
    await settle();
    http.expectNone(`${FARM_URL}/harvest`);

    pass(10);
    const request = await press('Parcela 1. Cosechar Leche', 'harvest');
    await answer(request, {
      farm: farmWith({}),
      gained: [{ item: 'milk', amount: 2 }],
      doubled: [1],
    });

    expect(play).toHaveBeenCalledWith('harvest');
    expect(play).toHaveBeenCalledWith('voice');
  });

  it('should trust the clock of the server, not the one of the browser', async () => {
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));

    await open(farmWith({ plots: [growing(1, '2026-12-23T12:05:00Z')] }));

    expect(button('Parcela 1, Leche. Falta 5 min')).toBeTruthy();
  });

  it('should pay for clocking in', async () => {
    const visit = { available: true, streak: 1, bricks: 1, chips: [50, 75, 100] };
    await open(farmWith({ visit }));

    const request = await press('Fichar', 'visit');
    await answer(request, {
      farm: farmWith({ visit: { ...visit, available: false } }),
      chips: 50,
      chipsDelta: 50,
    });

    expect(speech()).toBe('Primer día. Toma 50 fichas y un ladrillo. El ladrillo es simbólico.');
    expect(button('Ya has fichado').getAttribute('aria-disabled')).toBe('true');
  });

  it('should mix only what there are ingredients for', async () => {
    await open(farmWith({}, { milk: 3, pepsi: 2 }));

    const request = await press('Mezclar 2 de Pilk', 'mix');

    expect(request.request.body).toEqual({ item: 'pilk', amount: 2 });
  });

  it('should sell no more than Neco-Arc can still pay today', async () => {
    const market = { limitChips: 2000, remainingChips: 160, resetsAt: '2026-12-23T23:00:00Z' };
    await open(farmWith({ market }, { pilk: 5, lobotomy: 1 }));

    button('Vender 1 de Lobotomía').click();
    await settle();
    http.expectNone(`${FARM_URL}/sell`);
    const request = await press('Vender 2 de Pilk', 'sell');

    expect(request.request.body).toEqual({ item: 'pilk', amount: 2 });
  });

  it('should make the player wait for the new plot, because she does not feel like it', async () => {
    await open(farmWith({}, { brick: 2 }), 500);

    const request = await press('Encargar la obra', 'build');
    await answer(request, { farm: farmWith({ buildingEndsAt: '2026-12-23T13:00:00Z' }) });

    expect(speech()).toContain('1 h');
    expect(page.textContent).toContain('no tengo ganas');
  });

  it('should not build without chips or bricks', async () => {
    await open(farmWith({}, { brick: 1 }), 500);

    button('Encargar la obra').click();
    await settle();

    http.expectNone(`${FARM_URL}/build`);
  });

  it('should read the farm again when the building ends, and show the plot off', async () => {
    await open(farmWith({ buildingEndsAt: '2026-12-23T12:01:00Z' }));

    pass(60);
    http
      .expectOne(FARM_URL)
      .flush(farmWith({ now: '2026-12-23T12:01:00Z', plots: [1, 2, 3, 4, 5].map(empty) }));
    await settle();

    expect(speech()).toBe('Ya tienes tu parcela. No mires debajo.');
  });

  it('should explain a refusal in her own words', async () => {
    await open(farmWith({}, { pilk: 1 }));

    const request = await press('Vender 1 de Pilk', 'sell');
    request.flush({ error: { code: 'farm_limit_reached' } }, { status: 409, statusText: '' });
    await settle();

    expect(speech()).toContain('Me lo he gastado en latas.');
  });

  it('should fall apart when poked too much', async () => {
    await open(farmWith({}));

    for (let poke = 0; poke < 6; poke++) {
      button('Molestar a Neco-Arc').click();
    }

    await settle();
    expect(speech()).toBe('¡ME ESTOY DESMORONANDO!');
    expect(play).toHaveBeenLastCalledWith('falling-apart');
  });
});
