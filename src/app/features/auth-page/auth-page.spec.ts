import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { appConfig } from '../../app.config';

describe('Auth', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
  });

  async function open(url: string): Promise<HTMLElement> {
    const harness = await RouterTestingHarness.create(url);

    return harness.routeNativeElement as HTMLElement;
  }

  it('should say why the login failed', async () => {
    const page = await open('/auth?error=not_member');

    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Tu cuenta de Discord no está en el servidor.',
    );
  });

  it('should show nothing for a reason it does not know', async () => {
    const page = await open('/auth?error=made_up');

    expect(page.querySelector('[role=alert]')).toBeNull();
  });
});
