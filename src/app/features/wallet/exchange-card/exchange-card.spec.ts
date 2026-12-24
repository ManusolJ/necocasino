import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { WalletStore } from '@core/services/wallet-store';

import type { Wallet } from '@models/wallet';
import type { ExchangeKind } from '@models/exchange-kind';

import { ExchangeCard } from './exchange-card';

const BUY_URL = `${environment.apiUrl}/api/wallet/buy`;

const WALLET: Wallet = {
  chips: 3000,
  points: 40,
  exchange: {
    buyChipsPerPoint: 100,
    cashOutChipsPerPoint: 150,
    excluded: false,
    cashOut: {
      limitPoints: 100,
      usedPoints: 85,
      remainingPoints: 15,
      maxPoints: 15,
      resetsAt: '2026-12-23T23:00:00Z',
    },
  },
  dailyGift: {
    giftChips: 1000,
    belowChips: 1000,
    claimed: false,
    available: false,
    resetsAt: '2026-12-23T23:00:00Z',
  },
};

describe('ExchangeCard', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<ExchangeCard>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.expectNone((request) => request.method === 'POST'));

  async function render(kind: ExchangeKind, wallet = WALLET): Promise<void> {
    fixture = TestBed.createComponent(ExchangeCard);
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('wallet', wallet);
    await fixture.whenStable();
    page = fixture.nativeElement;
  }

  function field(): HTMLInputElement {
    return page.querySelector('input') as HTMLInputElement;
  }

  async function type(points: string): Promise<void> {
    field().value = points;
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    page.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  async function answer(respond: (request: TestRequest) => void): Promise<void> {
    respond(http.expectOne(BUY_URL));
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  function lose(request: TestRequest): void {
    request.error(new ProgressEvent('error'));
  }

  function alert(): string {
    return page.querySelector('[role=alert]')?.textContent ?? '';
  }

  it('should let a lost purchase be repeated even if the balance no longer covers it', async () => {
    await render('buy');
    await type('40');
    await submit();
    await answer(lose);
    expect(alert()).toContain('No sabemos si se completó el cambio de 40 puntos.');

    fixture.componentRef.setInput('wallet', { ...WALLET, points: 0 });
    await submit();

    await answer((request) =>
      request.flush({ wallet: WALLET, entry: { chipsDelta: 4000, pointsDelta: -40 } }),
    );
    expect(page.textContent).toContain('Has comprado 4.000 fichas.');
  });

  it('should still offer a lost purchase after leaving the page', async () => {
    await render('buy');
    await type('10');
    await submit();
    await answer(lose);
    fixture.destroy();

    await render('buy');

    expect(field().value).toBe('10');
    expect(alert()).toContain('No sabemos si se completó el cambio de 10 puntos.');
  });

  it('should show how an exchange ended even if the player left and came back', async () => {
    await render('buy');
    await type('10');
    await submit();
    fixture.destroy();
    await render('buy');
    expect(page.querySelector('[type=submit]')?.textContent).toContain('Comprando...');

    await answer((request) =>
      request.flush({ wallet: WALLET, entry: { chipsDelta: 1000, pointsDelta: -10 } }),
    );

    expect(page.textContent).toContain('Has comprado 1.000 fichas.');
    expect(field().value).toBe('');
  });

  it('should say why the API refused, until the amount changes', async () => {
    await render('buy');
    await type('10');
    await submit();
    await answer((request) =>
      request.flush(
        { error: { code: 'rate_limited' } },
        { status: 429, statusText: 'Too Many Requests' },
      ),
    );
    expect(alert()).toContain('Vas demasiado rápido.');

    await type('9');

    expect(alert()).toBe('');
  });

  it('should drop a refusal about the balance once a newer balance arrives', async () => {
    await render('buy');
    await type('10');
    await submit();
    await answer((request) =>
      request.flush(
        { error: { code: 'insufficient_points' } },
        { status: 409, statusText: 'Conflict' },
      ),
    );
    expect(alert()).toContain('No tienes tantos puntos.');

    TestBed.inject(WalletStore).show(WALLET);
    await fixture.whenStable();

    expect(alert()).toBe('');
  });

  it('should keep the receipt when the field loses focus', async () => {
    await render('buy');
    await type('10');
    await submit();
    await answer((request) =>
      request.flush({ wallet: WALLET, entry: { chipsDelta: 1000, pointsDelta: -10 } }),
    );

    field().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(page.textContent).toContain('Has comprado 1.000 fichas.');

    await submit();
    expect(page.textContent).toContain('Escribe cuántos puntos, sin decimales.');
  });

  it.each<[ExchangeKind, string, string]>([
    ['buy', '', 'Escribe cuántos puntos, sin decimales.'],
    ['buy', '0', 'Escribe cuántos puntos, sin decimales.'],
    ['buy', '41', 'No tienes tantos puntos.'],
    ['cash_out', '16', 'Te pasas del límite de puntos de hoy.'],
    ['cash_out', '21', 'No tienes tantas fichas.'],
  ])('should not send a %s of %o points', async (kind, points, message) => {
    await render(kind);

    await type(points);
    await submit();

    expect(page.textContent).toContain(message);
    expect(field().getAttribute('aria-invalid')).toBe('true');
  });

  it('should fill the most that can be cashed out', async () => {
    await render('cash_out');

    page.querySelector<HTMLButtonElement>('button[type=button]')?.click();
    await fixture.whenStable();

    expect(page.textContent?.replace(/\s+/g, ' ')).toContain(
      'Cuesta 2.250 fichas. Hoy puedes cambiar 15 puntos más.',
    );
  });

  it('should close the exchange to an excluded player', async () => {
    await render('cash_out', { ...WALLET, exchange: { ...WALLET.exchange, excluded: true } });

    const controls = page.querySelectorAll<HTMLInputElement>('input, button');

    expect([...controls].map((control) => control.disabled)).toEqual([true, true, true]);
  });
});
