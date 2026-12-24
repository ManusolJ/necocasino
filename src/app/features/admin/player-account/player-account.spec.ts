import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import type { AdminPlayer } from '@models/admin-player';

import { PlayerAccount } from './player-account';

const URL = `${environment.apiUrl}/api/admin/players/42`;

const PLAYER: AdminPlayer = {
  id: '42',
  displayName: 'Manu',
  avatarUrl: 'data:,',
  admin: false,
  blocked: false,
  createdAt: '2026-12-01T00:00:00Z',
  lastLoginAt: '2026-12-24T18:00:00Z',
  wallet: {
    chips: 1000,
    points: 100,
    exchange: {
      buyChipsPerPoint: 100,
      cashOutChipsPerPoint: 150,
      excluded: false,
      cashOut: {
        limitPoints: 100,
        usedPoints: 20,
        remainingPoints: 80,
        maxPoints: 6,
        resetsAt: '2026-12-24T23:00:00Z',
      },
    },
    dailyGift: {
      giftChips: 1000,
      belowChips: 1000,
      claimed: false,
      available: false,
      resetsAt: '2026-12-24T23:00:00Z',
    },
  },
  openRounds: [],
  actions: [],
};

describe('PlayerAccount', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<PlayerAccount>;

  async function open(player: Partial<AdminPlayer> = {}): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlayerAccount);
    fixture.componentRef.setInput('id', '42');
    page = fixture.nativeElement;
    document.body.append(page);
    fixture.detectChanges();
    http.expectOne(URL).flush({ ...PLAYER, ...player });
    await settle();
    http.expectOne(`${URL}/history`).flush({ entries: [], nextBefore: null });
    await settle();
  }

  afterEach(() => page.remove());

  async function settle(): Promise<void> {
    for (let i = 0; i < 2; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    }
  }

  function card(title: string): HTMLElement {
    const headings = [...page.querySelectorAll('h2')];

    return headings
      .find((heading) => heading.textContent === title)
      ?.closest('form, section') as HTMLElement;
  }

  function field(title: string, label: string): HTMLInputElement {
    const labels = [...card(title).querySelectorAll('label')];

    return labels.find((other) => other.textContent === label)?.control as HTMLInputElement;
  }

  async function fill(title: string, label: string, text: string): Promise<void> {
    field(title, label).value = text;
    field(title, label).dispatchEvent(new Event('input'));
    await settle();
  }

  async function take(): Promise<void> {
    const pills = [...card('Ajustar saldo').querySelectorAll('button')];
    pills.find((pill) => pill.textContent?.trim() === 'Quitar')?.click();
    await settle();
  }

  async function submit(title: string): Promise<void> {
    const form = card(title).closest('form') ?? card(title).querySelector('form');
    form?.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
  }

  async function answerRead(player: Partial<AdminPlayer>): Promise<void> {
    http.expectOne(URL).flush({ ...PLAYER, ...player });
    http.expectOne(`${URL}/history`).flush({ entries: [], nextBefore: null });
    await settle();
  }

  function adjusted(): TestRequest {
    return http.expectOne(`${URL}/adjustments`);
  }

  function buttonOf(title: string): string {
    return card(title).querySelector('[type=submit]')?.textContent?.trim() ?? '';
  }

  it('should show the balances, what is open and what admins did', async () => {
    await open({
      openRounds: [
        {
          id: 7,
          game: 'blackjack',
          gameName: 'Blackjack',
          stakedChips: 500,
          openedAt: '2026-12-24T18:00:00Z',
          expiresAt: '2026-12-24T18:10:00Z',
        },
      ],
      actions: [
        {
          id: 1,
          kind: 'adjustment',
          adminId: '99',
          adminName: null,
          chipsDelta: -1500,
          pointsDelta: 1,
          reason: 'Pagado dos veces',
          createdAt: '2026-12-24T18:00:00Z',
        },
      ],
    });

    expect(page.textContent).toContain('Hoy ha recibido 20 de 100 puntos');
    expect(page.textContent).toContain('Partida abierta de Blackjack: 500 fichas en juego.');
    expect(card('Cambios de administradores').textContent).toContain(
      'Ajuste: -1.500 fichas y +1 punto',
    );
    expect(card('Cambios de administradores').textContent).toContain('Pagado dos veces');
    expect(card('Cambios de administradores').textContent).toContain('99 - ');
  });

  it('should take what is asked, say what is left first, and read the account again', async () => {
    await open();
    await take();
    await fill('Ajustar saldo', 'Fichas', '300');
    await fill('Ajustar saldo', 'Puntos', '1');
    await fill('Ajustar saldo', 'Motivo', ' Un error ');

    expect(card('Ajustar saldo').textContent).toContain('Se quedará con 700 fichas y 99 puntos.');
    expect(buttonOf('Ajustar saldo')).toBe('Quitar 300 fichas y 1 punto');
    await submit('Ajustar saldo');
    await submit('Ajustar saldo');

    const request = adjusted();
    expect(request.request.body).toEqual({
      chipsDelta: -300,
      pointsDelta: -1,
      reason: 'Un error',
    });
    request.flush({ ...PLAYER, wallet: { ...PLAYER.wallet, chips: 700 } });
    await settle();
    expect(page.textContent).toContain('Hecho.');
    expect(field('Ajustar saldo', 'Fichas').value).toBe('');

    await answerRead({ wallet: { ...PLAYER.wallet, chips: 650 } });
    expect(page.textContent).toContain('650');
  });

  it('should repeat a lost adjustment with its key, and a different one with another', async () => {
    await open();
    await fill('Ajustar saldo', 'Fichas', '5');
    await fill('Ajustar saldo', 'Motivo', 'Regalo');
    const keys: (string | null)[] = [];

    for (const chips of ['5', '6', '5']) {
      await fill('Ajustar saldo', 'Fichas', chips);
      await submit('Ajustar saldo');
      const request = adjusted();
      keys.push(request.request.headers.get('Idempotency-Key'));
      request.error(new ProgressEvent('error'));
      await settle();
      await answerRead({});
    }

    expect(page.querySelector('[role=alert]')?.textContent).toContain('No sabemos si se hizo');
    expect(keys[2]).toBe(keys[0]);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('should use a new key for the same adjustment once the first is done', async () => {
    await open();
    const keys: (string | null)[] = [];

    for (let i = 0; i < 2; i++) {
      await fill('Ajustar saldo', 'Fichas', '5');
      await fill('Ajustar saldo', 'Motivo', 'Regalo');
      await submit('Ajustar saldo');
      const request = adjusted();
      keys.push(request.request.headers.get('Idempotency-Key'));
      request.flush(PLAYER);
      await settle();
      await answerRead({});
    }

    expect(keys[1]).not.toBe(keys[0]);
  });

  it.each([
    ['', '', 'Escribe cuántas fichas o cuántos puntos.'],
    ['1001', '', 'Solo tiene 1.000 fichas.'],
    ['-5', '', 'Escribe un número, sin signo ni decimales.'],
    ['0', '', 'El mínimo es 1.'],
    ['5', '101', 'Solo tiene 100 puntos.'],
  ])('should not take "%s" chips and "%s" points', async (chips, points, message) => {
    await open();
    await take();
    await fill('Ajustar saldo', 'Fichas', chips);
    await fill('Ajustar saldo', 'Puntos', points);
    await fill('Ajustar saldo', 'Motivo', 'Un error');
    await submit('Ajustar saldo');

    http.expectNone(`${URL}/adjustments`);
    expect(card('Ajustar saldo').textContent).toContain(message);
  });

  it('should give more than there is, up to a million', async () => {
    await open();
    await fill('Ajustar saldo', 'Fichas', '1000001');
    await submit('Ajustar saldo');
    expect(card('Ajustar saldo').textContent).toContain('El máximo es 1.000.000.');
    expect(card('Ajustar saldo').textContent).toContain('Escribe el motivo.');

    await fill('Ajustar saldo', 'Fichas', '1000000');
    await fill('Ajustar saldo', 'Motivo', 'a'.repeat(200));
    await submit('Ajustar saldo');
    adjusted();
  });

  it('should explain a refusal to the admin, not to the player', async () => {
    await open();
    await fill('Ajustar saldo', 'Puntos', '5');
    await fill('Ajustar saldo', 'Motivo', 'Regalo');
    await submit('Ajustar saldo');
    adjusted().flush(
      { error: { code: 'no_bot_account' } },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'El bot todavía no lo conoce',
    );
    await answerRead({});
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'El bot todavía no lo conoce',
    );
    expect(field('Ajustar saldo', 'Puntos').value).toBe('5');
    expect(field('Ajustar saldo', 'Motivo').value).toBe('Regalo');
  });

  it('should keep the reason of a block that could not be done', async () => {
    await open();
    await fill('Acceso', 'Motivo', 'Trampas');
    await submit('Acceso');
    http.expectOne(`${URL}/block`).error(new ProgressEvent('error'));
    await settle();
    await answerRead({});

    expect(card('Acceso').textContent).toContain('No se pudo hacer el cambio.');
    expect(field('Acceso', 'Motivo').value).toBe('Trampas');
  });

  it('should block with a reason, and then offer to unblock', async () => {
    await open();
    await submit('Acceso');
    http.expectNone(`${URL}/block`);
    expect(card('Acceso').textContent).toContain('Escribe el motivo.');

    await fill('Acceso', 'Motivo', 'Trampas');
    await submit('Acceso');
    const block = http.expectOne(`${URL}/block`);
    expect(block.request.method).toBe('PUT');
    expect(block.request.body).toEqual({ reason: 'Trampas' });
    block.flush({ ...PLAYER, blocked: true });
    await settle();
    await answerRead({ blocked: true });
    expect(buttonOf('Acceso')).toBe('Desbloquear');

    await fill('Acceso', 'Motivo', 'Perdonado');
    await submit('Acceso');
    const unblock = http.expectOne(`${URL}/block`);
    expect(unblock.request.method).toBe('DELETE');
    expect(unblock.request.body).toEqual({ reason: 'Perdonado' });
  });

  it('should not offer to block an admin', async () => {
    await open({ admin: true });

    expect(card('Acceso').textContent).toContain('no se puede bloquear');
    expect(card('Acceso').querySelector('button')).toBeNull();
  });

  it('should say that a player does not exist', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlayerAccount);
    fixture.componentRef.setInput('id', '42');
    page = fixture.nativeElement;
    fixture.detectChanges();
    http
      .expectOne(URL)
      .flush({ error: { code: 'player_not_found' } }, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(page.textContent).toContain('Este jugador no existe');
  });
});
