import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import type { Wallet } from '@models/wallet';
import type { DailyGift } from '@models/daily-gift';

import { DailyGiftCard } from './daily-gift-card';

const GIFT_URL = `${environment.apiUrl}/api/wallet/daily-gift`;

const AVAILABLE: DailyGift = {
  giftChips: 1000,
  belowChips: 1500,
  claimed: false,
  available: true,
  resetsAt: '2026-12-23T23:00:00Z',
};

const CLAIMED: DailyGift = { ...AVAILABLE, claimed: true, available: false };
const TOO_RICH: DailyGift = { ...AVAILABLE, available: false };

describe('DailyGiftCard', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<DailyGiftCard>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.expectNone(GIFT_URL));

  async function render(gift: DailyGift): Promise<void> {
    fixture = TestBed.createComponent(DailyGiftCard);
    page = fixture.nativeElement;
    await show(gift);
  }

  async function show(dailyGift: DailyGift): Promise<void> {
    fixture.componentRef.setInput('wallet', { dailyGift } as Wallet);
    await fixture.whenStable();
  }

  function button(): HTMLButtonElement {
    return page.querySelector('button') as HTMLButtonElement;
  }

  async function claim(respond: (request: TestRequest) => void): Promise<void> {
    button().click();
    await fixture.whenStable();
    respond(http.expectOne(GIFT_URL));
    await fixture.whenStable();
  }

  function refuse(code: string): (request: TestRequest) => void {
    return (request) => request.flush({ error: { code } }, { status: 409, statusText: code });
  }

  function alert(): string {
    return page.querySelector('[role=alert]')?.textContent ?? '';
  }

  it('should say what the player received', async () => {
    await render(AVAILABLE);
    expect(page.textContent).toContain('Llévate 1.000 gratis.');

    await claim((request) =>
      request.flush({ wallet: { dailyGift: CLAIMED }, entry: { chipsDelta: 1000 } }),
    );
    await show(CLAIMED);

    expect(page.textContent).toContain('Has recibido 1.000 fichas.');
    button().click();
    expect(button().getAttribute('aria-disabled')).toBe('true');
  });

  it.each([
    ['already claimed', CLAIMED, 'Ya la has reclamado hoy.'],
    ['not needed yet', TOO_RICH, 'Cuando tengas menos de 1.500 fichas'],
  ])('should not offer a gift %s', async (_, gift, message) => {
    await render(gift);

    expect(page.textContent).toContain(message);
    expect(button()).toBeNull();
  });

  it('should admit a lost answer until the wallet says the gift arrived', async () => {
    await render(AVAILABLE);
    await claim((request) => request.error(new ProgressEvent('error')));
    expect(alert()).toContain('No sabemos si has recibido las fichas.');

    await show(CLAIMED);
    expect(alert()).toBe('');

    await show(AVAILABLE);
    expect(alert()).toBe('');
  });

  it('should say why the API refused', async () => {
    await render(AVAILABLE);

    await claim(refuse('rate_limited'));

    expect(alert()).toContain('Vas demasiado rápido.');
  });

  it('should offer the next gift once the day changes', async () => {
    await render(AVAILABLE);
    await claim((request) =>
      request.flush({ wallet: { dailyGift: CLAIMED }, entry: { chipsDelta: 1000 } }),
    );

    await show({ ...AVAILABLE, resetsAt: '2026-12-24T23:00:00Z' });

    expect(page.textContent).not.toContain('Has recibido');
    expect(button().getAttribute('aria-disabled')).toBeNull();
  });
});
