import type { ComponentFixture } from '@angular/core/testing';
import type { TestRequest } from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import type { AdminGame } from '@models/admin-game';

import { GameEditor } from './game-editor';

const LIST_URL = `${environment.apiUrl}/api/admin/games`;

const DICE: AdminGame = {
  kind: 'dice',
  name: 'Dados',
  shortDescription: 'Alto o bajo.',
  description: 'Elige un número.',
  type: 'chance',
  risk: 'variable',
  players: { min: 1, max: 1 },
  minEntryChips: 100,
  maxEntryChips: 50000,
  featured: true,
  hidden: false,
  addedAt: '2026-12-23T00:00:00Z',
};

describe('GameEditor', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let fixture: ComponentFixture<GameEditor>;

  async function open(kind: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    Element.prototype.scrollIntoView = vi.fn();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GameEditor);
    fixture.componentRef.setInput('kind', kind);
    page = fixture.nativeElement;
    document.body.append(page);
    fixture.detectChanges();
    http.expectOne(LIST_URL).flush({ games: [DICE], missing: ['mines'] });
    await fixture.whenStable();
  }

  afterEach(() => {
    http.verify();
    page.remove();
  });

  function field(label: string): HTMLInputElement {
    const labels = [...page.querySelectorAll('label')];

    return labels.find((other) => other.textContent?.trim().startsWith(label))
      ?.control as HTMLInputElement;
  }

  async function fill(label: string, text: string): Promise<void> {
    field(label).value = text;
    field(label).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function switchOf(name: string): HTMLElement {
    const switches = [...page.querySelectorAll<HTMLElement>('[role=switch]')];

    return switches.find((other) => other.textContent?.trim().startsWith(name)) as HTMLElement;
  }

  async function toggle(name: string): Promise<string | null> {
    switchOf(name).click();
    await fixture.whenStable();

    return switchOf(name).getAttribute('aria-checked');
  }

  async function submit(): Promise<void> {
    page.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  async function answer(respond: (request: TestRequest) => void, kind = 'dice'): Promise<void> {
    respond(http.expectOne(`${LIST_URL}/${kind}`));
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  it('should add a missing game, hidden unless told otherwise', async () => {
    await open('mines');
    await fill('Nombre', ' Minas ');
    await fill('Frase de la tarjeta', 'Cuidado.');
    await fill('Cómo se juega', 'Evita las minas.');
    await submit();

    const draft = {
      name: 'Minas',
      shortDescription: 'Cuidado.',
      description: 'Evita las minas.',
      type: 'chance',
      risk: 'medium',
      players: { min: 1, max: 1 },
      minEntryChips: 100,
      maxEntryChips: 50000,
      featured: false,
      hidden: true,
    };
    await answer((request) => {
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual(draft);
      request.flush({ ...draft, kind: 'mines', addedAt: '2026-12-24T00:00:00Z' });
    }, 'mines');

    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Minas');
    expect(page.textContent).toContain('Está oculto, así que solo lo ven los administradores.');
  });

  it('should send every field of a game that changes', async () => {
    await open('dice');
    await fill('Entrada mínima', '1.000');
    await fill('Entrada máxima', '20000');
    await fill('Jugadores, máximo', '4');
    field('Riesgo').value = 'high';
    field('Riesgo').dispatchEvent(new Event('input'));
    field('Tipo').value = 'skill';
    field('Tipo').dispatchEvent(new Event('input'));
    expect(await toggle('Destacado')).toBe('false');
    expect(await toggle('Oculto')).toBe('true');
    await submit();

    const { kind, addedAt, ...same } = DICE;
    const draft = {
      ...same,
      type: 'skill',
      risk: 'high',
      players: { min: 1, max: 4 },
      minEntryChips: 1000,
      maxEntryChips: 20000,
      featured: false,
      hidden: true,
    };
    await answer((request) => {
      expect(request.request.body).toEqual(draft);
      request.flush({ ...draft, kind, addedAt });
    });
    expect(page.textContent).toContain('Está oculto');
  });

  it('should only say it is saved, and offer to open it, while nothing changes', async () => {
    await open('dice');
    await submit();
    await answer((request) => request.flush(DICE));
    expect(page.textContent).toContain('Los jugadores ya pueden verlo.');
    expect(page.querySelector('a[href="/games/dice"]')).not.toBeNull();

    await fill('Nombre', 'Otro');

    expect(page.textContent).not.toContain('Guardado.');
    expect(page.querySelector('a[href="/games/dice"]')).toBeNull();
  });

  it('should not lose a change made while it is being saved', async () => {
    await open('dice');
    await submit();

    expect(field('Nombre').readOnly).toBe(true);
    expect(field('Tipo').disabled).toBe(true);
    expect(field('Riesgo').disabled).toBe(true);
    expect(await toggle('Oculto')).toBe('false');

    await answer((request) => request.flush(DICE));
    expect(field('Nombre').readOnly).toBe(false);
  });

  it.each([
    ['Nombre', '  ', 'Escribe el nombre.'],
    ['Nombre', 'a'.repeat(41), 'Tiene 41 caracteres y el máximo es 40.'],
    ['Frase de la tarjeta', 'a'.repeat(121), 'Tiene 121 caracteres y el máximo es 120.'],
    ['Cómo se juega', 'a'.repeat(1001), 'Tiene 1.001 caracteres y el máximo es 1.000.'],
    ['Cómo se juega', '', 'Escribe cómo se juega.'],
    ['Entrada mínima', '0', 'El mínimo es 1.'],
    ['Entrada mínima', '', 'Escribe un número, sin decimales.'],
    ['Entrada mínima', '10,5', 'Escribe un número, sin decimales.'],
    ['Entrada máxima', '99', 'No puede ser menor que el mínimo.'],
    ['Entrada máxima', '1000001', 'El máximo es 1.000.000.'],
    ['Jugadores, máximo', '101', 'El máximo es 100.'],
  ])('should not send %s as "%s"', async (label, text, message) => {
    await open('dice');
    await fill(label, text);
    await submit();

    const described = field(label).getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(described)?.textContent).toBe(message);
    expect(document.activeElement).toBe(field(label));
  });

  it('should keep what was written when it could not be saved', async () => {
    await open('dice');
    await fill('Nombre', 'Nuevo');
    await submit();
    await submit();
    await answer((request) => request.error(new ProgressEvent('error')));

    expect(page.querySelector('[role=alert]')?.textContent).toContain('No se pudo guardar.');
    expect(field('Nombre').value).toBe('Nuevo');

    await submit();
    await answer((request) =>
      request.flush({ error: { code: 'not_admin' } }, { status: 403, statusText: 'Forbidden' }),
    );
    expect(page.querySelector('[role=alert]')?.textContent).toContain('Ya no tienes permiso');

    fixture.componentRef.setInput('kind', 'mines');
    await fixture.whenStable();
    expect(page.querySelector('[role=alert]')).toBeNull();
  });

  it('should warn before the tab closes only while there is something to lose', async () => {
    const warns = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    await open('dice');
    expect(warns()).toBe(false);

    await fill('Nombre', 'Otro');

    expect(warns()).toBe(true);
  });

  it('should not offer a form for a game without rules', async () => {
    await open('roulette');

    expect(page.querySelector('form')).toBeNull();
    expect(page.textContent).toContain('Este juego no existe');
  });
});
