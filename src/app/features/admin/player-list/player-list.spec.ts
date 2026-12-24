import type { TestRequest } from '@angular/common/http/testing';

import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { PlayerList } from './player-list';

describe('PlayerList', () => {
  let page: HTMLElement;
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  async function open(url: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/players', component: PlayerList }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    page = harness.routeNativeElement as HTMLElement;
  }

  function asked(query: string): Promise<TestRequest> {
    return vi.waitFor(() => {
      harness.detectChanges();

      return http.expectOne((request) => request.params.toString() === query);
    });
  }

  async function answer(query: string, total: number, ...names: string[]): Promise<void> {
    (await asked(query)).flush({
      total,
      players: names.map((name) => ({
        id: `id-${name}`,
        displayName: name,
        avatarUrl: 'data:,',
        chips: 1500,
        blocked: name === 'Tramposo',
        lastLoginAt: '2026-12-24T18:00:00Z',
      })),
    });
    await harness.fixture.whenStable();
  }

  function rows(): string[] {
    return [...page.querySelectorAll('li')].map((row) => row.textContent.replace(/\s+/g, ' '));
  }

  it('should list who matches the address, with a link to each account', async () => {
    await open('/admin/players?q=ma&sort=recent');
    await answer('q=ma&sort=recent&limit=50', 2, 'Manu', 'Tramposo');

    expect(page.querySelector('input')?.value).toBe('ma');
    expect(page.querySelector('select')?.selectedOptions[0].textContent).toContain('acceso');
    expect(page.textContent).toContain('2 jugadores');
    expect(rows()[0]).toContain('1.500 fichas');
    expect(rows()[0]).not.toContain('Bloqueado');
    expect(rows()[1]).toContain('Bloqueado');
    expect(page.querySelector('li a')?.getAttribute('href')).toBe('/admin/players/id-Manu');
    expect(page.textContent).not.toContain('Solo se muestran');
  });

  it('should say when there are more than it shows', async () => {
    await open('/admin/players');
    await answer('limit=50', 1200, 'Manu', 'Zoe');

    expect(page.textContent).toContain('1.200 jugadores');
    expect(page.textContent).toContain('Solo se muestran 2.');
  });

  it('should search what is typed, and offer to undo a search without results', async () => {
    await open('/admin/players?sort=chips');
    await answer('sort=chips&limit=50', 1, 'Manu');

    const box = page.querySelector('input') as HTMLInputElement;
    box.value = ' nadie ';
    box.dispatchEvent(new Event('input'));
    await answer('q=nadie&sort=chips&limit=50', 0);
    expect(TestBed.inject(Location).path()).toBe('/admin/players?q=nadie&sort=chips');
    expect(page.textContent).toContain('Ningún jugador coincide');

    page.querySelector('button')?.click();
    await answer('sort=chips&limit=50', 1, 'Manu');
    expect(box.value).toBe('');
    expect(rows().length).toBe(1);
  });

  it('should not offer to retry to someone who is no longer an admin', async () => {
    await open('/admin/players');
    (await asked('limit=50')).flush(
      { error: { code: 'not_admin' } },
      { status: 403, statusText: 'Forbidden' },
    );
    await harness.fixture.whenStable();

    expect(page.textContent).toContain('Ya no tienes permiso');
    expect(page.querySelector('button')).toBeNull();
  });
});
