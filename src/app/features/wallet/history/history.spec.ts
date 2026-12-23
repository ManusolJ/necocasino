import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ExchangeStore } from '@core/services/exchange-store';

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
    http
      .expectOne((request) => request.url.endsWith('/api/games'))
      .flush({ games: [{ kind: 'coin_toss', name: 'Cara o cruz' }] });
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
