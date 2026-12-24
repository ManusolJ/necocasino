import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ExchangeStore } from '@core/services/exchange-store';
import { DailyGiftStore } from '@core/services/daily-gift-store';

import type { HistoryPage } from '@models/history-page';

import { History } from './history';

describe('History', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<History>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(History);
    page = fixture.nativeElement;
    document.body.append(page);
    fixture.detectChanges();
    await answer('', [9, 8], 8);
  });

  function historyOf(ids: number[], nextBefore: number | null): HistoryPage {
    return {
      nextBefore,
      entries: ids.map((id) => ({
        id,
        kind: 'round_prize',
        chipsDelta: id,
        pointsDelta: 0,
        roundId: id,
        game: 'coin_toss',
        gameName: 'Cara o cruz',
        createdAt: '2026-12-23T18:05:00Z',
      })),
    };
  }

  function asked(query: string): TestRequest {
    return http.expectOne(
      (request) => request.url.endsWith('/api/history') && request.params.toString() === query,
    );
  }

  async function answer(query: string, ids: number[], nextBefore: number | null): Promise<void> {
    asked(query).flush(historyOf(ids, nextBefore));
    await fixture.whenStable();
  }

  function endExchange(): void {
    TestBed.inject(ExchangeStore).send('buy', 1);
    http
      .expectOne((request) => request.url.endsWith('/api/wallet/buy'))
      .error(new ProgressEvent('error'));
    fixture.detectChanges();
  }

  function click(name: string): void {
    const buttons = [...page.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.trim() === name)?.click();
    fixture.detectChanges();
  }

  function deltas(): string[] {
    return [...page.querySelectorAll('li')].map((row) => /\+\d+/.exec(row.textContent)?.[0] ?? '');
  }

  it('should name each round after its game', () => {
    expect(page.querySelector('li')?.textContent).toContain('Cara o cruz');
    expect(page.querySelector('li')?.textContent).toContain('Premio - ');
  });

  it('should put the movements of one day under one heading, also across pages', async () => {
    click('Cargar más');
    const older = historyOf([7, 6], null);
    older.entries[1].createdAt = '2026-12-21T18:05:00Z';
    asked('before=8').flush(older);
    await fixture.whenStable();

    const lists = [...page.querySelectorAll('ul')].map((list) => list.children.length);
    expect(lists).toEqual([3, 1]);
    expect(page.querySelectorAll('h3').length).toBe(2);
  });

  it('should keep the rows of one tab until those of the next are there', async () => {
    click('Apuestas');
    expect(deltas()).toEqual(['+9', '+8']);

    click('Cargar más');
    http.expectNone((request) => request.params.has('before'));
    await answer('group=rounds', [5], null);
    expect(deltas()).toEqual(['+5']);
  });

  it('should keep the button while it tries again', async () => {
    click('Apuestas');
    asked('group=rounds').error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(deltas()).toEqual([]);

    click('Reintentar');
    expect(page.textContent).toContain('No se pudieron cargar los movimientos.');
    await answer('group=rounds', [5], null);
    expect(deltas()).toEqual(['+5']);
  });

  it('should change tab with the arrow keys', () => {
    const press = (key: string) => {
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key }));
      fixture.detectChanges();

      return document.activeElement;
    };
    page.querySelector<HTMLElement>('[role=tab]')?.focus();

    expect(press('ArrowLeft')?.textContent).toContain('Apuestas');
    asked('group=rounds');
    expect(document.activeElement?.getAttribute('aria-selected')).toBe('true');
    expect(press('ArrowRight')?.textContent).toContain('Todo');
    expect(press('End')?.textContent).toContain('Apuestas');
    expect(press('Home')?.textContent).toContain('Todo');
  });

  it('should add older movements until there are no more', async () => {
    click('Cargar más');
    await answer('before=8', [7], null);

    expect(deltas()).toEqual(['+9', '+8', '+7']);
    expect(document.activeElement).toBe(page.querySelectorAll('li')[2]);
    expect(page.textContent).not.toContain('Cargar más');
  });

  it('should drop an older page that arrives after changing tab', async () => {
    click('Cargar más');
    const late = asked('before=8');
    click('Apuestas');
    await answer('group=rounds', [5], 5);

    late.flush(historyOf([7], 7));
    await fixture.whenStable();

    expect(deltas()).toEqual(['+5']);
    click('Cargar más');
    asked('group=rounds&before=5');
  });

  it('should show a daily gift as soon as it is claimed', async () => {
    TestBed.inject(DailyGiftStore).claim();
    http
      .expectOne((request) => request.url.endsWith('/api/wallet/daily-gift'))
      .flush({ wallet: {}, entry: {} });
    fixture.detectChanges();
    const [gift] = historyOf([10], null).entries;
    asked('').flush({
      nextBefore: null,
      entries: [{ ...gift, kind: 'daily_gift', roundId: null, game: null, gameName: null }],
    });
    await fixture.whenStable();

    expect(page.querySelector('li')?.textContent).toContain('Limosna de Neco-Arc');
  });

  it("should name an adjustment, and leave out the chips it didn't move", async () => {
    click('Cargar más');
    const [adjustment] = historyOf([7], null).entries;
    asked('before=8').flush({
      nextBefore: null,
      entries: [
        {
          ...adjustment,
          kind: 'adjustment',
          chipsDelta: 0,
          pointsDelta: 25,
          roundId: null,
          game: null,
          gameName: null,
        },
      ],
    });
    await fixture.whenStable();

    const row = page.querySelectorAll('li')[2].textContent;
    expect(row).toContain('Ajuste de un administrador');
    expect(row).toContain('puntos');
    expect(row).not.toContain('fichas');
  });

  it("should read another player's movements, and again when they change", async () => {
    fixture.componentRef.setInput('playerId', '42');
    fixture.detectChanges();
    const url = (request: { url: string }) => request.url.endsWith('/api/admin/players/42/history');
    http.expectOne(url).flush(historyOf([3], 3));
    await fixture.whenStable();
    expect(deltas()).toEqual(['+3']);

    click('Cargar más');
    http.expectOne((request) => url(request) && request.params.get('before') === '3');
    fixture.componentRef.setInput('changes', 1);
    fixture.detectChanges();
    http.expectOne((request) => url(request) && !request.params.has('before'));
  });

  it('should read the list once more for a movement made while it was loading', async () => {
    endExchange();
    const first = asked('');
    endExchange();
    first.flush(historyOf([10, 9], null));
    await vi.waitFor(async () => {
      fixture.detectChanges();
      await answer('', [11, 10], null);
    });

    expect(deltas()).toEqual(['+11', '+10']);
  });
});
