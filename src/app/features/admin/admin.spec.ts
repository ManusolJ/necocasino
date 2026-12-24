import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { Admin } from './admin';

describe('Admin', () => {
  async function render(missing: string[]): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/api/admin/games'))
      .flush({
        missing,
        games: [
          { kind: 'dice', name: 'Dados', featured: true, hidden: false },
          { kind: 'slots', name: 'Tragaperras', featured: false, hidden: true },
        ],
      });
    await fixture.whenStable();

    return fixture.nativeElement;
  }

  function rows(page: HTMLElement): string[] {
    return [...page.querySelectorAll('li')].map((row) => {
      const texts = [...row.querySelectorAll('p')].map((text) => text.textContent);

      return `${texts.join(' ')} ${row.querySelector('a')?.getAttribute('href')}`
        .replace(/\s+/g, ' ')
        .trim();
    });
  }

  it('should list the games to add before the ones in the casino', async () => {
    expect(rows(await render(['mines']))).toEqual([
      'mines /admin/games/mines',
      'Dados dice - Visible - Destacado /admin/games/dice',
      'Tragaperras slots - Oculto /admin/games/slots',
    ]);
  });

  it('should not offer to retry to someone who is no longer an admin', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/api/admin/games'))
      .flush({ error: { code: 'not_admin' } }, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Ya no tienes permiso');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('should not mention games to add when there are none', async () => {
    expect((await render([])).textContent).not.toContain('Por añadir');
  });
});
